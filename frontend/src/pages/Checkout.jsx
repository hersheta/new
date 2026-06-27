import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, Truck, CreditCard } from "lucide-react";
import { useCart } from "../context/CartContext";
import { api, inr } from "../lib/api";
import { toast } from "sonner";

const Checkout = () => {
  const { items, subtotal, shippingFee, total, clear } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    address_line: "",
    city: "",
    state: "",
    pincode: "",
    notes: "",
  });

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const placeOrder = async (paid = false) => {
    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({
          product_id: i.product_id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image_url: i.image_url,
        })),
        shipping: {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          address_line: form.address_line,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
        payment_method: paid ? "razorpay" : "cod",
        notes: form.notes || null,
      };
      const res = await api.post("/orders", payload);
      clear();
      navigate(`/order-success/${res.data.id}/${res.data.access_token}`);
    } catch (e) {
      const msg = e?.response?.data?.detail || "Could not place order. Check your details.";
      toast.error(typeof msg === "string" ? msg : "Could not place order");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Your cart is empty");

    // Validate
    for (const [k, v] of Object.entries(form)) {
      if (k === "notes") continue;
      if (!v) return toast.error(`Please fill ${k.replace("_", " ")}`);
    }

    if (paymentMethod === "cod") {
      return placeOrder(false);
    }

    // Mock Razorpay flow
    setSubmitting(true);
    try {
      await api.post("/razorpay/create-order", { amount: total });
      // Simulate payment delay
      await new Promise((r) => setTimeout(r, 800));
      await api.post("/razorpay/verify", {
        razorpay_order_id: "mock_order",
        razorpay_payment_id: "mock_payment",
        razorpay_signature: "mock_signature",
      });
      toast.success("Payment successful (demo mode)");
      await placeOrder(true);
    } catch (err) {
      toast.error("Payment failed");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <h2 className="font-heading font-black text-4xl">Your cart is empty</h2>
        <Link to="/shop" className="vv-btn-primary mt-6 inline-flex" data-testid="empty-checkout-shop-btn">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest mb-6 hover:text-[#FF4D6D]"
          data-testid="checkout-back-btn"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2.5} /> Back to shop
        </Link>

        <h1 className="font-heading font-black text-4xl md:text-6xl tracking-tighter mb-2">Checkout</h1>
        <p className="text-[#595959] mb-10">Guest checkout — no account needed. Pinky promise.</p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 shadow-[4px_4px_0_#1C1C1C]">
              <div className="flex items-center gap-2 mb-4">
                <Truck className="w-5 h-5" strokeWidth={2.5} />
                <h2 className="font-heading font-black text-xl">Shipping details</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input className="vv-input md:col-span-2" placeholder="Full name" value={form.full_name} onChange={update("full_name")} required data-testid="checkout-name" />
                <input type="email" className="vv-input" placeholder="Email" value={form.email} onChange={update("email")} required data-testid="checkout-email" />
                <input className="vv-input" placeholder="Phone" value={form.phone} onChange={update("phone")} required data-testid="checkout-phone" />
                <input className="vv-input md:col-span-2" placeholder="Address (house, street, area)" value={form.address_line} onChange={update("address_line")} required data-testid="checkout-address" />
                <input className="vv-input" placeholder="City" value={form.city} onChange={update("city")} required data-testid="checkout-city" />
                <input className="vv-input" placeholder="State" value={form.state} onChange={update("state")} required data-testid="checkout-state" />
                <input className="vv-input md:col-span-2" placeholder="Pincode" value={form.pincode} onChange={update("pincode")} required data-testid="checkout-pincode" />
                <textarea className="vv-input md:col-span-2" placeholder="Order notes (optional)" rows={3} value={form.notes} onChange={update("notes")} data-testid="checkout-notes" />
              </div>
            </section>

            <section className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 shadow-[4px_4px_0_#1C1C1C]">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-5 h-5" strokeWidth={2.5} />
                <h2 className="font-heading font-black text-xl">Payment</h2>
              </div>
              <div className="space-y-3">
                <label className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${paymentMethod === "razorpay" ? "border-[#FF4D6D] bg-[#FFE5EC]" : "border-[#1C1C1C] bg-white"}`}>
                  <input type="radio" name="pm" value="razorpay" checked={paymentMethod === "razorpay"} onChange={() => setPaymentMethod("razorpay")} className="accent-[#FF4D6D]" data-testid="payment-razorpay-radio" />
                  <div className="flex-1">
                    <div className="font-heading font-black">Razorpay <span className="vv-badge-primary ml-2">DEMO</span></div>
                    <div className="text-xs text-[#595959]">Cards, UPI, wallets. Demo mode — no real charge.</div>
                  </div>
                </label>
                <label className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${paymentMethod === "cod" ? "border-[#FF4D6D] bg-[#FFE5EC]" : "border-[#1C1C1C] bg-white"}`}>
                  <input type="radio" name="pm" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="accent-[#FF4D6D]" data-testid="payment-cod-radio" />
                  <div className="flex-1">
                    <div className="font-heading font-black">Cash on Delivery</div>
                    <div className="text-xs text-[#595959]">Pay with cash when your order arrives.</div>
                  </div>
                </label>
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-1">
            <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 shadow-[4px_4px_0_#1C1C1C] sticky top-28">
              <h2 className="font-heading font-black text-xl mb-4">Order summary</h2>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {items.map((i) => (
                  <div key={i.product_id} className="flex gap-3" data-testid={`summary-item-${i.product_id}`}>
                    <img src={i.image_url} alt={i.name} className="w-14 h-14 object-cover rounded-lg border-2 border-[#1C1C1C]" />
                    <div className="flex-1 text-sm">
                      <div className="font-bold leading-tight line-clamp-2">{i.name}</div>
                      <div className="text-[#595959]">Qty {i.quantity}</div>
                    </div>
                    <div className="font-heading font-black text-sm">{inr(i.price * i.quantity)}</div>
                  </div>
                ))}
              </div>
              <div className="border-t-2 border-dashed border-[#1C1C1C] my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-[#595959]">Subtotal</span><span className="font-bold">{inr(subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-[#595959]">Shipping</span><span className="font-bold">{shippingFee === 0 ? "FREE" : inr(shippingFee)}</span></div>
              </div>
              <div className="border-t-2 border-dashed border-[#1C1C1C] my-4" />
              <div className="flex items-center justify-between mb-4">
                <span className="font-heading font-black text-lg">Total</span>
                <span className="font-heading font-black text-3xl text-[#FF4D6D]" data-testid="checkout-total">{inr(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="vv-btn-primary w-full justify-center"
                data-testid="place-order-btn"
              >
                <Lock className="w-4 h-4" strokeWidth={2.5} />
                {submitting ? "Processing…" : paymentMethod === "razorpay" ? `Pay ${inr(total)}` : "Place order"}
              </button>
              <p className="text-[10px] uppercase tracking-widest text-[#595959] text-center mt-3 font-bold">
                Secure checkout · {paymentMethod === "razorpay" ? "Razorpay (demo)" : "Cash on Delivery"}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
