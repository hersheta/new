import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Package, ArrowRight } from "lucide-react";
import { api, inr } from "../lib/api";

const OrderSuccess = () => {
  const { orderId, token } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api
      .get(`/orders/${orderId}`, { params: { access_token: token } })
      .then((res) => setOrder(res.data))
      .catch(() => {});
  }, [orderId, token]);

  if (!order) {
    return (
      <div className="py-24 text-center">
        <div className="font-heading font-black text-2xl">Loading order…</div>
      </div>
    );
  }

  return (
    <div className="py-16 md:py-24">
      <div className="max-w-3xl mx-auto px-4 md:px-8 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-[#A7E8D0] border-2 border-[#1C1C1C] flex items-center justify-center shadow-[6px_6px_0_#1C1C1C] vv-float">
          <CheckCircle2 className="w-10 h-10" strokeWidth={2.5} />
        </div>
        <h1 className="font-heading font-black text-4xl md:text-6xl tracking-tighter mt-6">
          Order placed!
        </h1>
        <p className="text-[#595959] text-lg mt-3">
          Thanks {order.shipping.full_name.split(" ")[0]} — your glow-up is on its way.
        </p>

        <div className="mt-10 bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 md:p-8 shadow-[6px_6px_0_#1C1C1C] text-left">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-4 border-b-2 border-dashed border-[#1C1C1C]">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">Order number</div>
              <div className="font-heading font-black text-xl" data-testid="order-number">{order.order_number}</div>
            </div>
            <div className="flex flex-col items-start md:items-end">
              <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">Payment</div>
              <div className="font-heading font-black text-xl uppercase">
                {order.payment_method} · {order.payment_status}
              </div>
            </div>
          </div>

          <div className="py-4 space-y-3">
            {order.items.map((i) => (
              <div key={i.product_id} className="flex gap-3">
                <img src={i.image_url} alt={i.name} className="w-14 h-14 object-cover rounded-lg border-2 border-[#1C1C1C]" />
                <div className="flex-1 text-sm">
                  <div className="font-bold leading-tight">{i.name}</div>
                  <div className="text-[#595959]">Qty {i.quantity} · {inr(i.price)}</div>
                </div>
                <div className="font-heading font-black">{inr(i.price * i.quantity)}</div>
              </div>
            ))}
          </div>

          <div className="border-t-2 border-dashed border-[#1C1C1C] pt-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-[#595959]">Subtotal</span><span className="font-bold">{inr(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-[#595959]">Shipping</span><span className="font-bold">{order.shipping_fee === 0 ? "FREE" : inr(order.shipping_fee)}</span></div>
            <div className="flex justify-between text-lg pt-2">
              <span className="font-heading font-black">Total</span>
              <span className="font-heading font-black text-[#FF4D6D]">{inr(order.total)}</span>
            </div>
          </div>

          <div className="mt-6 p-4 border-2 border-[#1C1C1C] rounded-xl bg-[#FFE5EC] flex items-start gap-3">
            <Package className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={2.5} />
            <div className="text-sm">
              <div className="font-bold">Shipping to</div>
              <div className="text-[#595959]">
                {order.shipping.full_name} · {order.shipping.phone}<br />
                {order.shipping.address_line}, {order.shipping.city}, {order.shipping.state} – {order.shipping.pincode}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4 flex-wrap">
          <Link to="/" className="vv-btn-primary" data-testid="success-home-btn">
            Back to home <ArrowRight className="w-4 h-4" strokeWidth={3} />
          </Link>
          <Link to="/shop" className="vv-btn-secondary" data-testid="success-shop-btn">
            Keep shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;
