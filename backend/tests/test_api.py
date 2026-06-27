"""
Verve & Vanity Backend API tests
Covers: products, admin auth, razorpay (mocked), orders, admin stats
"""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://active-girl-eats.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_PASSWORD = "admin123"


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
    return r.json()["token"]


@pytest.fixture
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ---- root ----
class TestRoot:
    def test_root_ok(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert "Verve" in data["message"] or "up" in data["message"].lower()


# ---- products ----
class TestProducts:
    def test_list_products_returns_seed(self, client):
        r = client.get(f"{API}/products")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 12, f"Expected 12+ seeded products, got {len(items)}"
        cats = {p["category"] for p in items}
        assert "fashion" in cats
        assert "snacks" in cats

    def test_filter_fashion(self, client):
        r = client.get(f"{API}/products", params={"category": "fashion"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 6
        assert all(p["category"] == "fashion" for p in items)

    def test_filter_snacks(self, client):
        r = client.get(f"{API}/products", params={"category": "snacks"})
        assert r.status_code == 200
        items = r.json()
        assert len(items) >= 6
        assert all(p["category"] == "snacks" for p in items)

    def test_get_product_by_id(self, client):
        items = client.get(f"{API}/products").json()
        pid = items[0]["id"]
        r = client.get(f"{API}/products/{pid}")
        assert r.status_code == 200
        assert r.json()["id"] == pid

    def test_get_product_unknown_404(self, client):
        r = client.get(f"{API}/products/does-not-exist-xyz")
        assert r.status_code == 404


# ---- admin auth ----
class TestAdminAuth:
    def test_login_success(self, client):
        r = client.post(f"{API}/admin/login", json={"password": ADMIN_PASSWORD})
        assert r.status_code == 200
        assert "token" in r.json()
        assert r.json()["token"] == "vv-admin-secret-token"

    def test_login_wrong_password(self, client):
        r = client.post(f"{API}/admin/login", json={"password": "wrong-pass"})
        assert r.status_code == 401

    def test_create_product_without_token_401(self, client):
        payload = {
            "name": "TEST_Unauthorized", "description": "should fail",
            "price": 100, "category": "fashion", "sub_category": "Test",
            "image_url": "https://x/y.jpg",
        }
        r = client.post(f"{API}/products", json=payload)
        assert r.status_code == 401

    def test_create_and_delete_product_with_token(self, client, admin_headers):
        payload = {
            "name": "TEST_Admin Created", "description": "temp",
            "price": 199, "category": "snacks", "sub_category": "Test",
            "image_url": "https://images.unsplash.com/photo-1.jpg",
            "badge": "NEW",
        }
        r = client.post(f"{API}/products", json=payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        created = r.json()
        assert created["name"] == payload["name"]
        assert "id" in created
        pid = created["id"]

        # verify GET persists
        g = client.get(f"{API}/products/{pid}")
        assert g.status_code == 200
        assert g.json()["price"] == 199

        # delete
        d = client.delete(f"{API}/products/{pid}", headers=admin_headers)
        assert d.status_code == 200
        assert d.json().get("success") is True

        # confirm deleted
        g2 = client.get(f"{API}/products/{pid}")
        assert g2.status_code == 404


# ---- razorpay mocked ----
class TestRazorpay:
    def test_create_order_mocked(self, client):
        r = client.post(f"{API}/razorpay/create-order", json={"amount": 1500})
        assert r.status_code == 200
        data = r.json()
        assert data["currency"] == "INR"
        assert data["mocked"] is True
        assert data["id"].startswith("order_mock_")
        assert data["amount"] == 150000  # paise

    def test_verify_mocked(self, client):
        r = client.post(f"{API}/razorpay/verify", json={
            "razorpay_order_id": "a", "razorpay_payment_id": "b", "razorpay_signature": "c"
        })
        assert r.status_code == 200
        d = r.json()
        assert d["verified"] is True
        assert d["mocked"] is True


# ---- orders ----
def _sample_shipping():
    return {
        "full_name": "Test Buyer", "email": "buyer@test.com",
        "phone": "9999999999", "address_line": "1 Test Lane",
        "city": "Mumbai", "state": "MH", "pincode": "400001",
    }


def _item(price=1500, qty=1):
    return {
        "product_id": "p1", "name": "Sample", "price": price,
        "quantity": qty, "image_url": "https://x/y.jpg"
    }


class TestOrders:
    def test_create_razorpay_order_free_shipping(self, client):
        payload = {
            "items": [_item(price=1500, qty=1)],
            "shipping": _sample_shipping(),
            "payment_method": "razorpay",
        }
        r = client.post(f"{API}/orders", json=payload)
        assert r.status_code == 200, r.text
        o = r.json()
        assert o["payment_status"] == "paid"
        assert o["shipping_fee"] == 0
        assert o["subtotal"] == 1500
        assert o["total"] == 1500
        assert o["order_number"].startswith("VV-")
        TestOrders.razorpay_order_id = o["id"]

    def test_create_order_below_999_charges_shipping(self, client):
        payload = {
            "items": [_item(price=200, qty=1)],
            "shipping": _sample_shipping(),
            "payment_method": "razorpay",
        }
        r = client.post(f"{API}/orders", json=payload)
        assert r.status_code == 200
        o = r.json()
        assert o["shipping_fee"] == 49
        assert o["total"] == 249

    def test_create_cod_order_pending(self, client):
        payload = {
            "items": [_item(price=1200, qty=1)],
            "shipping": _sample_shipping(),
            "payment_method": "cod",
        }
        r = client.post(f"{API}/orders", json=payload)
        assert r.status_code == 200
        o = r.json()
        assert o["payment_status"] == "pending"
        assert o["payment_method"] == "cod"

    def test_list_orders_requires_admin(self, client):
        r = client.get(f"{API}/orders")
        assert r.status_code == 401

    def test_list_orders_with_admin(self, client, admin_headers):
        r = client.get(f"{API}/orders", headers=admin_headers)
        assert r.status_code == 200
        orders = r.json()
        assert isinstance(orders, list)
        assert len(orders) >= 1

    def test_update_order_status(self, client, admin_headers):
        # create a fresh one
        payload = {
            "items": [_item(price=1500, qty=1)],
            "shipping": _sample_shipping(),
            "payment_method": "razorpay",
        }
        oid = client.post(f"{API}/orders", json=payload).json()["id"]
        r = client.patch(f"{API}/orders/{oid}/status",
                         params={"order_status": "shipped"},
                         headers=admin_headers)
        assert r.status_code == 200
        # verify
        g = client.get(f"{API}/orders/{oid}")
        assert g.status_code == 200
        assert g.json()["order_status"] == "shipped"


# ---- admin stats ----
class TestAdminStats:
    def test_stats_requires_admin(self, client):
        r = client.get(f"{API}/admin/stats")
        assert r.status_code == 401

    def test_stats_ok(self, client, admin_headers):
        r = client.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        d = r.json()
        for k in ["products_count", "orders_count", "paid_orders", "revenue", "recent_orders"]:
            assert k in d
        assert d["products_count"] >= 12
        assert isinstance(d["recent_orders"], list)
