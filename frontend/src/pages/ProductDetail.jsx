import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingBag, Star, Truck, ShieldCheck, Heart } from "lucide-react";
import { api, inr } from "../lib/api";
import { useCart } from "../context/CartContext";
import { toast } from "sonner";

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="font-heading font-black text-2xl">Loading…</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-24 text-center">
        <h2 className="font-heading font-black text-4xl">Product not found</h2>
        <Link to="/shop" className="vv-btn-primary mt-6 inline-flex" data-testid="back-to-shop-btn">
          Back to shop
        </Link>
      </div>
    );
  }

  const handleAdd = () => {
    addItem(product, qty);
    toast.success(`Added ${qty} × ${product.name}`);
  };

  const handleBuyNow = () => {
    addItem(product, qty);
    navigate("/checkout");
  };

  return (
    <div className="py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest mb-6 hover:text-[#FF4D6D]"
          data-testid="product-back-btn"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.5} /> Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="border-2 border-[#1C1C1C] rounded-2xl overflow-hidden bg-[#FFE5EC] shadow-[8px_8px_0_#1C1C1C]">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full aspect-square object-cover"
              data-testid="product-detail-image"
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className={product.category === "fashion" ? "vv-badge-fashion" : "vv-badge-wellness"}>
                {product.sub_category}
              </span>
              {product.badge && <span className="vv-badge-primary">{product.badge}</span>}
            </div>
            <h1 className="font-heading font-black text-4xl md:text-5xl tracking-tighter" data-testid="product-detail-name">
              {product.name}
            </h1>
            <div className="flex items-center gap-2 mt-3">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#FF4D6D] text-[#FF4D6D]" />
              ))}
              <span className="text-sm font-bold ml-1">{product.rating?.toFixed?.(1) ?? "4.8"}</span>
              <span className="text-sm text-[#595959]">· {product.reviews_count || 24} reviews</span>
            </div>

            <div className="font-heading font-black text-5xl mt-6 text-[#FF4D6D]" data-testid="product-detail-price">
              {inr(product.price)}
            </div>
            <p className="mt-4 text-[#1C1C1C] text-base md:text-lg leading-relaxed">{product.description}</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex items-center border-2 border-[#1C1C1C] rounded-full overflow-hidden shadow-[3px_3px_0_#1C1C1C]">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-12 flex items-center justify-center hover:bg-[#FFE5EC]"
                  data-testid="product-qty-minus"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" strokeWidth={3} />
                </button>
                <span className="px-4 font-heading font-black text-xl min-w-[40px] text-center" data-testid="product-qty-value">
                  {qty}
                </span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-12 flex items-center justify-center hover:bg-[#FFE5EC]"
                  data-testid="product-qty-plus"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" strokeWidth={3} />
                </button>
              </div>
              <button onClick={handleAdd} className="vv-btn-secondary" data-testid="product-add-to-cart-btn">
                <ShoppingBag className="w-4 h-4" strokeWidth={2.5} /> Add to cart
              </button>
              <button onClick={handleBuyNow} className="vv-btn-primary" data-testid="product-buy-now-btn">
                Buy now
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: Truck, label: "Free shipping ₹999+" },
                { icon: ShieldCheck, label: "Authentic & lab-tested" },
                { icon: Heart, label: "Cruelty-free, always" },
              ].map(({ icon: Icon, label }, i) => (
                <div key={i} className="flex items-center gap-3 p-3 border-2 border-[#1C1C1C] rounded-2xl bg-white">
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                  <span className="text-sm font-bold">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
