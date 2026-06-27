from fastapi import FastAPI, APIRouter, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import re
import time
import uuid
import logging
from collections import defaultdict, deque
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, conint
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta

import jwt  # PyJWT


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD')
JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALG = "HS256"
JWT_TTL_HOURS = 8
LOGIN_MAX_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 900  # 15 min
SEARCH_MAX_LEN = 64
MAX_LINE_QTY = 99
SHIPPING_FREE_THRESHOLD = 999.0
SHIPPING_FEE = 49.0

if not ADMIN_PASSWORD:
    raise RuntimeError("ADMIN_PASSWORD must be set in environment")
if not JWT_SECRET or len(JWT_SECRET) < 32:
    raise RuntimeError("JWT_SECRET must be set in environment (>=32 chars)")

app = FastAPI(title="Verve & Vanity API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------------- Utilities ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def issue_admin_jwt() -> str:
    payload = {
        "sub": "admin",
        "iat": int(time.time()),
        "exp": int(time.time()) + JWT_TTL_HOURS * 3600,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def verify_admin_jwt(token: str) -> bool:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        return payload.get("sub") == "admin"
    except jwt.PyJWTError:
        return False


def require_admin(authorization: Optional[str]):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing admin token")
    token = authorization.replace("Bearer ", "").strip()
    if not verify_admin_jwt(token):
        raise HTTPException(status_code=401, detail="Invalid or expired admin token")


# Simple in-memory rate limiter for login (per-IP)
_login_attempts: dict = defaultdict(deque)


def check_login_rate(ip: str):
    now = time.time()
    bucket = _login_attempts[ip]
    while bucket and now - bucket[0] > LOGIN_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= LOGIN_MAX_ATTEMPTS:
        raise HTTPException(status_code=429, detail="Too many attempts. Try again later.")


def record_login_attempt(ip: str):
    _login_attempts[ip].append(time.time())


def client_ip(req: Request) -> str:
    xff = req.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    return req.client.host if req.client else "unknown"


# Security headers middleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


# ---------------- Models ----------------
class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float = Field(ge=0)
    category: Literal["fashion", "snacks"]
    sub_category: str
    image_url: str
    images: List[str] = []
    badge: Optional[str] = None
    in_stock: bool = True
    rating: float = 4.5
    reviews_count: int = 0
    created_at: str = Field(default_factory=now_iso)


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    price: float = Field(gt=0)
    category: Literal["fashion", "snacks"]
    sub_category: str = Field(min_length=1, max_length=80)
    image_url: str = Field(min_length=8, max_length=500)
    images: List[str] = []
    badge: Optional[str] = Field(default=None, max_length=40)
    in_stock: bool = True


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: Optional[float] = Field(default=None, gt=0)
    category: Optional[Literal["fashion", "snacks"]] = None
    sub_category: Optional[str] = Field(default=None, max_length=80)
    image_url: Optional[str] = Field(default=None, max_length=500)
    images: Optional[List[str]] = None
    badge: Optional[str] = Field(default=None, max_length=40)
    in_stock: Optional[bool] = None


class CartLineIn(BaseModel):
    """Client-supplied. We DO NOT trust price; only product_id + quantity."""
    product_id: str
    quantity: conint(gt=0, le=MAX_LINE_QTY)


class CartLineStored(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    image_url: str


class ShippingAddress(BaseModel):
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=20)
    address_line: str = Field(min_length=3, max_length=300)
    city: str = Field(min_length=1, max_length=80)
    state: str = Field(min_length=1, max_length=80)
    pincode: str = Field(min_length=3, max_length=15)


class OrderCreate(BaseModel):
    items: List[CartLineIn] = Field(min_length=1, max_length=50)
    shipping: ShippingAddress
    payment_method: Literal["razorpay", "cod"]
    notes: Optional[str] = Field(default=None, max_length=500)


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_number: str = Field(default_factory=lambda: "VV-" + str(uuid.uuid4())[:8].upper())
    access_token: str = Field(default_factory=lambda: uuid.uuid4().hex)
    items: List[CartLineStored]
    shipping: ShippingAddress
    payment_method: Literal["razorpay", "cod"]
    payment_status: Literal["pending", "paid", "failed"] = "pending"
    order_status: Literal["placed", "shipped", "delivered", "cancelled"] = "placed"
    subtotal: float
    shipping_fee: float
    total: float
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)


class AdminLogin(BaseModel):
    password: str = Field(min_length=1, max_length=200)


class RazorpayOrderRequest(BaseModel):
    amount: float = Field(gt=0, le=10_000_000)


class RazorpayVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "Verve & Vanity API up", "version": "1.1"}


# ---- Products ----
@api_router.get("/products", response_model=List[Product])
async def list_products(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category and category in ("fashion", "snacks"):
        query["category"] = category
    if search:
        # Defence against ReDoS: cap length, escape regex metachars
        safe = re.escape(search.strip()[:SEARCH_MAX_LEN])
        if safe:
            query["name"] = {"$regex": safe, "$options": "i"}
    docs = await db.products.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    doc = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Product not found")
    return doc


@api_router.post("/products", response_model=Product)
async def create_product(payload: ProductCreate, authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    product = Product(**payload.model_dump())
    await db.products.insert_one(product.model_dump())
    return product


@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, payload: ProductUpdate, authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    update_data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    doc = await db.products.find_one({"id": product_id}, {"_id": 0})
    return doc


@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"success": True, "deleted_id": product_id}


# ---- Razorpay (MOCKED — replace with real SDK before production) ----
@api_router.post("/razorpay/create-order")
async def razorpay_create_order(req: RazorpayOrderRequest):
    """MOCKED Razorpay order creation. Replace with real razorpay SDK call in production."""
    fake_order_id = f"order_mock_{uuid.uuid4().hex[:14]}"
    return {
        "id": fake_order_id,
        "amount": int(req.amount * 100),
        "currency": "INR",
        "status": "created",
        "mocked": True,
    }


@api_router.post("/razorpay/verify")
async def razorpay_verify(req: RazorpayVerifyRequest):
    """MOCKED signature verification.
    PRODUCTION: replace with `razorpay_client.utility.verify_payment_signature(...)`."""
    return {"verified": True, "mocked": True}


# ---- Orders ----
@api_router.post("/orders")
async def create_order(payload: OrderCreate):
    # Re-price every line server-side from DB. Client-supplied price is NEVER trusted.
    product_ids = [i.product_id for i in payload.items]
    product_docs = await db.products.find(
        {"id": {"$in": product_ids}}, {"_id": 0}
    ).to_list(len(product_ids))
    by_id = {p["id"]: p for p in product_docs}

    missing = [pid for pid in product_ids if pid not in by_id]
    if missing:
        raise HTTPException(status_code=400, detail=f"Unknown products: {missing}")

    stored_items: List[CartLineStored] = []
    for line in payload.items:
        p = by_id[line.product_id]
        if not p.get("in_stock", True):
            raise HTTPException(status_code=400, detail=f"Out of stock: {p['name']}")
        stored_items.append(CartLineStored(
            product_id=p["id"],
            name=p["name"],
            price=float(p["price"]),
            quantity=line.quantity,
            image_url=p["image_url"],
        ))

    subtotal = round(sum(i.price * i.quantity for i in stored_items), 2)
    shipping_fee = 0.0 if subtotal >= SHIPPING_FREE_THRESHOLD else SHIPPING_FEE
    total = round(subtotal + shipping_fee, 2)

    # In production: Razorpay status must only be 'paid' AFTER real HMAC verification.
    # In demo mode (mocked verify) we mark it paid; in real mode the /verify endpoint
    # must call razorpay_client.utility.verify_payment_signature.
    payment_status = "paid" if payload.payment_method == "razorpay" else "pending"

    order = Order(
        items=stored_items,
        shipping=payload.shipping,
        payment_method=payload.payment_method,
        payment_status=payment_status,
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        total=total,
        notes=payload.notes,
    )
    await db.orders.insert_one(order.model_dump())
    # Return full order + access_token to the buyer (one-time, allows guest to view their receipt)
    return order.model_dump()


@api_router.get("/orders", response_model=List[Order])
async def list_orders(authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    docs = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/orders/{order_id}")
async def get_order(
    order_id: str,
    access_token: Optional[str] = None,
    authorization: Optional[str] = Header(None),
):
    """Guests must supply ?access_token=<token returned at order creation>.
    Admins (with valid bearer token) can read any order without the access_token."""
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")

    admin_ok = bool(authorization and authorization.startswith("Bearer ") and
                    verify_admin_jwt(authorization.replace("Bearer ", "").strip()))
    if not admin_ok:
        if not access_token or access_token != doc.get("access_token"):
            raise HTTPException(status_code=403, detail="Invalid or missing access token")
    return doc


@api_router.patch("/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    order_status: str,
    authorization: Optional[str] = Header(None),
):
    require_admin(authorization)
    if order_status not in ("placed", "shipped", "delivered", "cancelled"):
        raise HTTPException(status_code=400, detail="Invalid status")
    result = await db.orders.update_one({"id": order_id}, {"$set": {"order_status": order_status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"success": True}


# ---- Admin ----
@api_router.post("/admin/login")
async def admin_login(payload: AdminLogin, request: Request):
    ip = client_ip(request)
    check_login_rate(ip)
    if payload.password != ADMIN_PASSWORD:
        record_login_attempt(ip)
        raise HTTPException(status_code=401, detail="Invalid password")
    return {"token": issue_admin_jwt(), "expires_in_hours": JWT_TTL_HOURS}


@api_router.get("/admin/stats")
async def admin_stats(authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    products_count = await db.products.count_documents({})
    fashion_count = await db.products.count_documents({"category": "fashion"})
    snacks_count = await db.products.count_documents({"category": "snacks"})
    orders_count = await db.orders.count_documents({})
    paid_orders = await db.orders.count_documents({"payment_status": "paid"})

    revenue_agg = await db.orders.aggregate([
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}},
    ]).to_list(1)
    revenue = revenue_agg[0]["total"] if revenue_agg else 0

    recent_orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)

    return {
        "products_count": products_count,
        "fashion_count": fashion_count,
        "snacks_count": snacks_count,
        "orders_count": orders_count,
        "paid_orders": paid_orders,
        "revenue": round(revenue, 2),
        "recent_orders": recent_orders,
    }


# ---- Seed (admin-only) ----
SEED_PRODUCTS = [
    {"name": "Pearl Drop Hoop Earrings",
     "description": "Hand-finished gold-tone hoops with a single freshwater pearl drop. Lightweight, hypoallergenic, made to be worn every day.",
     "price": 899, "category": "fashion", "sub_category": "Jewelry",
     "image_url": "https://images.unsplash.com/photo-1631832725617-d28dbbb3a29a?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
     "badge": "BESTSELLER"},
    {"name": "Glow Serum Lip Tint",
     "description": "A buildable lip and cheek tint with hyaluronic acid. 6 shades from honey-nude to wine. Vegan and cruelty-free.",
     "price": 549, "category": "fashion", "sub_category": "Beauty",
     "image_url": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
     "badge": "NEW"},
    {"name": "Rosé Quilted Mini Bag",
     "description": "Pillow-soft quilted shoulder bag in dusty rose with a chunky gold chain. Fits a phone, lippie and card holder.",
     "price": 1799, "category": "fashion", "sub_category": "Bags",
     "image_url": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Sculpt High-Rise Leggings",
     "description": "Buttery-soft 4-way stretch leggings with a sculpting waistband and side pocket. Built for pilates, lifts and brunch runs.",
     "price": 1299, "category": "fashion", "sub_category": "Activewear",
     "image_url": "https://images.unsplash.com/photo-1609377375722-46264cf88939?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
     "badge": "BESTSELLER"},
    {"name": "Sunset Tinted Cat-Eye Shades",
     "description": "Oversized cat-eye sunnies with peach-tinted lenses and 100% UV protection. Comes with a velvet pouch.",
     "price": 749, "category": "fashion", "sub_category": "Accessories",
     "image_url": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Crystal Charm Anklet Set",
     "description": "Set of 3 dainty anklets with rose quartz, freshwater pearl and gold star charms. Adjustable clasp.",
     "price": 599, "category": "fashion", "sub_category": "Jewelry",
     "image_url": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Cookies & Cream Protein Bar (Box of 6)",
     "description": "20g whey protein, 4g sugar, real cocoa crunch. The post-pilates bar that actually tastes like dessert.",
     "price": 749, "category": "snacks", "sub_category": "Protein Bars",
     "image_url": "https://images.unsplash.com/photo-1621057621391-7ed446a24b41?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
     "badge": "BESTSELLER"},
    {"name": "Almond Butter Energy Bites (Pack of 12)",
     "description": "Date, oats, almond butter and dark chocolate. No refined sugar. Perfect 4pm pick-me-up.",
     "price": 449, "category": "snacks", "sub_category": "Energy Bites",
     "image_url": "https://images.unsplash.com/photo-1554886729-fe8d4499a108?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Berry Glow Whey Shake",
     "description": "Single-serve grab-and-go shake. 24g protein, mixed berries, no added sugar. Ready when you are.",
     "price": 159, "category": "snacks", "sub_category": "Shakes",
     "image_url": "https://images.unsplash.com/photo-1622485831395-1c4b6f5b3a5e?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
     "badge": "NEW"},
    {"name": "Trail Mix Tin — Rose & Pistachio",
     "description": "Roasted almonds, pistachios, cranberries, cacao nibs and a hint of rose. The prettiest desk-drawer snack.",
     "price": 399, "category": "snacks", "sub_category": "Mixes",
     "image_url": "https://images.unsplash.com/photo-1599599810769-bcde5a160d32?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Matcha Collagen Latte Sachets",
     "description": "Ceremonial matcha + 5g marine collagen. Just whisk into hot water or oat milk. 14 sachets per box.",
     "price": 899, "category": "snacks", "sub_category": "Drinks",
     "image_url": "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
    {"name": "Salted Caramel Oat Bites (Pack of 8)",
     "description": "Slow-baked oat squares with sea salt, jaggery and coconut. 100% vegan, gluten-free.",
     "price": 379, "category": "snacks", "sub_category": "Energy Bites",
     "image_url": "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"},
]


@api_router.post("/seed")
async def seed_products(authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"seeded": False, "message": f"{existing} products already exist."}
    products = [Product(**p).model_dump() for p in SEED_PRODUCTS]
    await db.products.insert_many(products)
    return {"seeded": True, "count": len(products)}


# Include the router in the main app
app.include_router(api_router)

# CORS — allow_credentials=False because we use stateless bearer tokens (no cookies)
_origins = os.environ.get('CORS_ORIGINS', '*').split(',')
app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityHeadersMiddleware)


@app.on_event("startup")
async def on_startup():
    """Auto-seed on first boot."""
    try:
        existing = await db.products.count_documents({})
        if existing == 0:
            products = [Product(**p).model_dump() for p in SEED_PRODUCTS]
            await db.products.insert_many(products)
            logger.info("Seeded %d products on startup", len(products))
    except Exception as e:
        logger.warning("Startup seed failed: %s", e)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
