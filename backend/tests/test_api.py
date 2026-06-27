"""
Verve & Vanity Backend API tests (Iteration 2 — security-hardened)
Covers: JWT admin auth, rate-limit, server-side re-pricing, qty bounds, ReDoS-safe search,
guest order access_token gating, security headers, seed lockdown.
"""
import os
import time
import pytest
import requests
import urllib.parse

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_PASSWORD = "VerveAdmin@2026"
OLD_ADMIN_PASSWORD = "admin123"
OLD_STATIC_TOKEN = "vv-admin-secret-token"


# ---- fixtures ----
@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client):
    r = client.post(f"{API}/admin/login", json={"password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.text}"
    tok = r.json()["token"]
    assert tok and tok != OLD_STATIC_TOKEN
    assert tok.count(".") == 2, f"Expected 3-segment JWT, got: {tok}"
    return tok


@pytest.fixture
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


def _shipping():
    return {
        "full_name": "Test Buyer", "email": "buyer@test.com",
        "phone": "9999999999", "address_line": "1 Test Lane",
        "city": "Mumbai", "state": "MH", "pincode": "400001",
    }


# ---- root + security headers ----
class TestRoot:
    def test_root_ok(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        assert "message" in r.json()

    def test_security_headers_present(self, client):
        r = client.get(f"{API}/")
        assert r.headers.get("X-Content-Type-Options") == "nosniff"
        assert r.headers.get("X-Frame-Options") == "DENY"
        assert r.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "Strict-Transport-Security" in r.headers


# ---- admin auth ----
class TestAdminAuth:
    def test_login_wrong_old_password_returns_401(self, client):
        r = client.post(f"{API}/admin/login", json={"password": OLD_ADMIN_PASSWORD})
        assert r.status_code == 401

    def test_login_correct_password_returns_jwt(self, client):
        r = client.post(f"{API}/admin/login", json={"password": ADMIN_PASSWORD})
        assert r.status_code == 200
        tok = r.json()["token"]
        assert tok != OLD_STATIC_TOKEN
        assert tok.count(".") == 2
        # base64 segments
        for seg in tok.split("."):
            assert len(seg) > 0

    def test_static_token_rejected_on_orders(self, client):
        r = client.get(f"{API}/orders", headers={"Authorization": f"Bearer {OLD_STATIC_TOKEN}"})
        assert r.status_code == 401

    def test_fresh_jwt_works_on_orders(self, client, admin_headers):
        r = client.get(f"{API}/orders", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_login_rate_limit(self):
        # Fresh session with distinct XFF to avoid contaminating other tests' bucket
        s = requests.Session()
        ip = f"10.99.{int(time.time()) % 250}.{int(time.time()*7) % 250}"
        headers = {"Content-Type": "application/json", "X-Forwarded-For": ip}
        statuses = []
        for _ in range(6):
            r = s.post(f"{API}/admin/login", json={"password": "WRONG"}, headers=headers)
            statuses.append(r.status_code)
        # First 5 should be 401, 6th should be 429
        assert statuses[:5] == [401] * 5, f"Expected 5x401, got {statuses}"
        assert statuses[5] == 429, f"Expected 429 on 6th, got {statuses}"


# ---- seed lockdown ----
class TestSeed:
    def test_seed_requires_admin(self, client):
        r = client.post(f"{API}/seed")
        assert r.status_code == 401


# ---- products + ReDoS-safe search ----
class TestProducts:
    def test_list_products_returns_seed(self, client):
        r = client.get(f"{API}/products")
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 12

    def test_search_regex_bomb_safe(self, client):
        # 'a+)+$' URL-encoded
        bomb = "(a+)+$"
        start = time.time()
        r = client.get(f"{API}/products", params={"search": bomb}, timeout=5)
        elapsed = time.time() - start
        assert r.status_code == 200
        assert elapsed <= 2.0, f"ReDoS: search took {elapsed:.2f}s"
        # Server escapes the input — likely zero matches
        assert isinstance(r.json(), list)


# ---- orders: server re-pricing, qty bounds, unknown product ----
class TestOrderCreation:
    @pytest.fixture(autouse=True)
    def _setup(self, client):
        # cache a real product
        items = client.get(f"{API}/products").json()
        # pick the earrings (₹899) if present; else first product
        self.p = next((x for x in items if x["price"] == 899), items[0])

    def test_client_price_is_ignored(self, client):
        payload = {
            # client tries to send price=1 (should be ignored)
            "items": [{"product_id": self.p["id"], "quantity": 1, "price": 1}],
            "shipping": _shipping(),
            "payment_method": "cod",
        }
        r = client.post(f"{API}/orders", json=payload)
        assert r.status_code == 200, r.text
        o = r.json()
        assert o["subtotal"] == float(self.p["price"])
        assert o["items"][0]["price"] == float(self.p["price"])

    def test_quantity_zero_rejected(self, client):
        r = client.post(f"{API}/orders", json={
            "items": [{"product_id": self.p["id"], "quantity": 0}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 422

    def test_quantity_negative_rejected(self, client):
        r = client.post(f"{API}/orders", json={
            "items": [{"product_id": self.p["id"], "quantity": -1}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 422

    def test_quantity_over_cap_rejected(self, client):
        r = client.post(f"{API}/orders", json={
            "items": [{"product_id": self.p["id"], "quantity": 100}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 422

    def test_unknown_product_id_400(self, client):
        r = client.post(f"{API}/orders", json={
            "items": [{"product_id": "does-not-exist-xyz", "quantity": 1}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 400

    def test_order_includes_access_token(self, client):
        r = client.post(f"{API}/orders", json={
            "items": [{"product_id": self.p["id"], "quantity": 1}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 200
        o = r.json()
        assert "access_token" in o
        assert isinstance(o["access_token"], str)
        assert len(o["access_token"]) == 32
        assert all(c in "0123456789abcdef" for c in o["access_token"])


# ---- guest order access_token gating ----
class TestOrderAccess:
    @pytest.fixture(scope="class")
    def created_order(self):
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        items = s.get(f"{API}/products").json()
        p = items[0]
        r = s.post(f"{API}/orders", json={
            "items": [{"product_id": p["id"], "quantity": 1}],
            "shipping": _shipping(), "payment_method": "cod",
        })
        assert r.status_code == 200
        return r.json()

    def test_get_order_without_token_403(self, client, created_order):
        r = client.get(f"{API}/orders/{created_order['id']}")
        assert r.status_code == 403

    def test_get_order_wrong_token_403(self, client, created_order):
        r = client.get(f"{API}/orders/{created_order['id']}", params={"access_token": "wrong"})
        assert r.status_code == 403

    def test_get_order_correct_token_200(self, client, created_order):
        r = client.get(f"{API}/orders/{created_order['id']}",
                       params={"access_token": created_order["access_token"]})
        assert r.status_code == 200
        assert r.json()["id"] == created_order["id"]

    def test_get_order_admin_jwt_no_token_200(self, client, admin_headers, created_order):
        r = client.get(f"{API}/orders/{created_order['id']}", headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["id"] == created_order["id"]
