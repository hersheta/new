from fastapi import FastAPI, APIRouter, HTTPException, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')
ADMIN_TOKEN = os.environ.get('ADMIN_TOKEN', 'vv-admin-secret-token')

app = FastAPI(title="Verve & Vanity API")
api_router = APIRouter(prefix="/api")


# ---------------- Models ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float  # in INR
    category: Literal["fashion", "snacks"]
    sub_category: str
    image_url: str
    images: List[str] = []
    badge: Optional[str] = None  # e.g. "BESTSELLER", "NEW"
    in_stock: bool = True
    rating: float = 4.5
    reviews_count: int = 0
    created_at: str = Field(default_factory=now_iso)


class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: Literal["fashion", "snacks"]
    sub_category: str
    image_url: str
    images: List[str] = []
    badge: Optional[str] = None
    in_stock: bool = True


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[Literal["fashion", "snacks"]] = None
    sub_category: Optional[str] = None
    image_url: Optional[str] = None
    images: Optional[List[str]] = None
    badge: Optional[str] = None
    in_stock: Optional[bool] = None


class CartLine(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    image_url: str


class ShippingAddress(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    address_line: str
    city: str
    state: str
    pincode: str


class OrderCreate(BaseModel):
    items: List[CartLine]
    shipping: ShippingAddress
    payment_method: Literal["razorpay", "cod"]
    notes: Optional[str] = None


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_number: str = Field(default_factory=lambda: "VV-" + str(uuid.uuid4())[:8].upper())
    items: List[CartLine]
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
    password: str


class RazorpayOrderRequest(BaseModel):
    amount: float  # in INR


class RazorpayVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# ---------------- Auth helper ----------------
def require_admin(authorization: Optional[str]):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing admin token")
    token = authorization.replace("Bearer ", "").strip()
    if token != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid admin token")


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "Verve & Vanity API up", "version": "1.0"}


# ---- Products ----
@api_router.get("/products", response_model=List[Product])
async def list_products(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category and category in ("fashion", "snacks"):
        query["category"] = category
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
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


# ---- Razorpay (MOCKED) ----
@api_router.post("/razorpay/create-order")
async def razorpay_create_order(req: RazorpayOrderRequest):
    """MOCKED Razorpay order creation. Returns a fake order_id."""
    fake_order_id = f"order_mock_{uuid.uuid4().hex[:14]}"
    return {
        "id": fake_order_id,
        "amount": int(req.amount * 100),  # paise
        "currency": "INR",
        "status": "created",
        "mocked": True,
    }


@api_router.post("/razorpay/verify")
async def razorpay_verify(req: RazorpayVerifyRequest):
    """MOCKED signature verification. Always returns success in demo mode."""
    return {"verified": True, "mocked": True}


# ---- Orders ----
@api_router.post("/orders", response_model=Order)
async def create_order(payload: OrderCreate):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    subtotal = sum(item.price * item.quantity for item in payload.items)
    shipping_fee = 0.0 if subtotal >= 999 else 49.0
    total = subtotal + shipping_fee

    payment_status = "paid" if payload.payment_method == "razorpay" else "pending"

    order = Order(
        items=payload.items,
        shipping=payload.shipping,
        payment_method=payload.payment_method,
        payment_status=payment_status,
        subtotal=round(subtotal, 2),
        shipping_fee=shipping_fee,
        total=round(total, 2),
        notes=payload.notes,
    )
    await db.orders.insert_one(order.model_dump())
    return order


@api_router.get("/orders", response_model=List[Order])
async def list_orders(authorization: Optional[str] = Header(None)):
    require_admin(authorization)
    docs = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")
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
async def admin_login(payload: AdminLogin):
    if payload.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid password")
    return {"token": ADMIN_TOKEN}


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


# ---- Seed ----
SEED_PRODUCTS = [
    # Fashion / accessories / beauty
    {
        "name": "Pearl Drop Hoop Earrings",
        "description": "Hand-finished gold-tone hoops with a single freshwater pearl drop. Lightweight, hypoallergenic, made to be worn every day.",
        "price": 899, "category": "fashion", "sub_category": "Jewelry",
        "image_url": "https://images.unsplash.com/photo-1631832725617-d28dbbb3a29a?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
        "badge": "BESTSELLER",
    },
    {
        "name": "Glow Serum Lip Tint",
        "description": "A buildable lip and cheek tint with hyaluronic acid. 6 shades from honey-nude to wine. Vegan and cruelty-free.",
        "price": 549, "category": "fashion", "sub_category": "Beauty",
        "image_url": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
        "badge": "NEW",
    },
    {
        "name": "Rosé Quilted Mini Bag",
        "description": "Pillow-soft quilted shoulder bag in dusty rose with a chunky gold chain. Fits a phone, lippie and card holder.",
        "price": 1799, "category": "fashion", "sub_category": "Bags",
        "image_url": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
    {
        "name": "Sculpt High-Rise Leggings",
        "description": "Buttery-soft 4-way stretch leggings with a sculpting waistband and side pocket. Built for pilates, lifts and brunch runs.",
        "price": 1299, "category": "fashion", "sub_category": "Activewear",
        "image_url": "https://images.unsplash.com/photo-1609377375722-46264cf88939?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
        "badge": "BESTSELLER",
    },
    {
        "name": "Sunset Tinted Cat-Eye Shades",
        "description": "Oversized cat-eye sunnies with peach-tinted lenses and 100% UV protection. Comes with a velvet pouch.",
        "price": 749, "category": "fashion", "sub_category": "Accessories",
        "image_url": "https://images.unsplash.com/photo-1572635196237-14b3f281503f?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
    {
        "name": "Crystal Charm Anklet Set",
        "description": "Set of 3 dainty anklets with rose quartz, freshwater pearl and gold star charms. Adjustable clasp.",
        "price": 599, "category": "fashion", "sub_category": "Jewelry",
        "image_url": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },

    # Snacks / wellness
    {
        "name": "Cookies & Cream Protein Bar (Box of 6)",
        "description": "20g whey protein, 4g sugar, real cocoa crunch. The post-pilates bar that actually tastes like dessert.",
        "price": 749, "category": "snacks", "sub_category": "Protein Bars",
        "image_url": "https://images.unsplash.com/photo-1621057621391-7ed446a24b41?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
        "badge": "BESTSELLER",
    },
    {
        "name": "Almond Butter Energy Bites (Pack of 12)",
        "description": "Date, oats, almond butter and dark chocolate. No refined sugar. Perfect 4pm pick-me-up.",
        "price": 449, "category": "snacks", "sub_category": "Energy Bites",
        "image_url": "https://images.unsplash.com/photo-1554886729-fe8d4499a108?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
    {
        "name": "Berry Glow Whey Shake",
        "description": "Single-serve grab-and-go shake. 24g protein, mixed berries, no added sugar. Ready when you are.",
        "price": 159, "category": "snacks", "sub_category": "Shakes",
        "image_url": "https://images.unsplash.com/photo-1622485831395-1c4b6f5b3a5e?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
        "badge": "NEW",
    },
    {
        "name": "Trail Mix Tin — Rose & Pistachio",
        "description": "Roasted almonds, pistachios, cranberries, cacao nibs and a hint of rose. The prettiest desk-drawer snack.",
        "price": 399, "category": "snacks", "sub_category": "Mixes",
        "image_url": "https://images.unsplash.com/photo-1599599810769-bcde5a160d32?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
    {
        "name": "Matcha Collagen Latte Sachets",
        "description": "Ceremonial matcha + 5g marine collagen. Just whisk into hot water or oat milk. 14 sachets per box.",
        "price": 899, "category": "snacks", "sub_category": "Drinks",
        "image_url": "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
    {
        "name": "Salted Caramel Oat Bites (Pack of 8)",
        "description": "Slow-baked oat squares with sea salt, jaggery and coconut. 100% vegan, gluten-free.",
        "price": 379, "category": "snacks", "sub_category": "Energy Bites",
        "image_url": "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?crop=entropy&cs=srgb&fm=jpg&w=900&q=85",
    },
]


@api_router.post("/seed")
async def seed_products():
    """Idempotent seed: only inserts if products collection is empty."""
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"seeded": False, "message": f"{existing} products already exist."}
    products = [Product(**p).model_dump() for p in SEED_PRODUCTS]
    await db.products.insert_many(products)
    return {"seeded": True, "count": len(products)}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
)
logger = logging.getLogger(__name__)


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
