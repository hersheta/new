import React, { useEffect, useState } from "react";
import { api, inr } from "../lib/api";
import { toast } from "sonner";

const STATUSES = ["placed", "shipped", "delivered", "cancelled"];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [openId, setOpenId] = useState(null);

  const load = () => {
    api.get("/orders").then((res) => setOrders(res.data)).catch(() => {});
  };
  useEffect(load, []);

  const changeStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, null, { params: { order_status: status } });
      toast.success("Status updated");
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading font-black text-4xl md:text-5xl tracking-tighter">Orders</h1>
        <p className="text-[#595959] mt-1">{orders.length} total order{orders.length !== 1 ? "s" : ""}.</p>
      </div>

      <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl overflow-hidden shadow-[4px_4px_0_#1C1C1C]">
        <table className="min-w-full">
          <thead className="bg-[#FFE5EC] border-b-2 border-[#1C1C1C] text-left text-xs uppercase tracking-widest font-bold">
            <tr>
              <th className="p-4">Order</th>
              <th className="p-4 hidden md:table-cell">Customer</th>
              <th className="p-4 hidden lg:table-cell">Payment</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <React.Fragment key={o.id}>
                <tr
                  className="border-b border-[#1C1C1C]/10 hover:bg-[#FFE5EC]/50 cursor-pointer"
                  onClick={() => setOpenId(openId === o.id ? null : o.id)}
                  data-testid={`admin-order-row-${o.id}`}
                >
                  <td className="p-4">
                    <div className="font-heading font-bold">{o.order_number}</div>
                    <div className="text-xs text-[#595959]">{new Date(o.created_at).toLocaleDateString()}</div>
                  </td>
                  <td className="p-4 hidden md:table-cell">
                    <div className="font-bold text-sm">{o.shipping.full_name}</div>
                    <div className="text-xs text-[#595959]">{o.shipping.email}</div>
                  </td>
                  <td className="p-4 hidden lg:table-cell">
                    <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full border-2 border-[#1C1C1C] ${o.payment_status === "paid" ? "bg-[#A7E8D0]" : "bg-[#FFE5EC]"}`}>
                      {o.payment_method} · {o.payment_status}
                    </span>
                  </td>
                  <td className="p-4">
                    <select
                      value={o.order_status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                      className="vv-input py-2 px-3 text-sm"
                      data-testid={`order-status-select-${o.id}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right font-heading font-black">{inr(o.total)}</td>
                </tr>
                {openId === o.id && (
                  <tr className="bg-[#FFE5EC]/40 border-b border-[#1C1C1C]/10">
                    <td colSpan={5} className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs uppercase tracking-widest text-[#595959] font-bold mb-2">Items</div>
                          <div className="space-y-2">
                            {o.items.map((i) => (
                              <div key={i.product_id} className="flex gap-3 text-sm">
                                <img src={i.image_url} alt={i.name} className="w-10 h-10 object-cover rounded border-2 border-[#1C1C1C]" />
                                <div className="flex-1">
                                  <div className="font-bold">{i.name}</div>
                                  <div className="text-[#595959]">Qty {i.quantity} · {inr(i.price)}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs uppercase tracking-widest text-[#595959] font-bold mb-2">Shipping</div>
                          <div className="text-sm">
                            <div className="font-bold">{o.shipping.full_name}</div>
                            <div className="text-[#595959]">{o.shipping.phone} · {o.shipping.email}</div>
                            <div className="text-[#595959] mt-1">
                              {o.shipping.address_line}, {o.shipping.city}, {o.shipping.state} – {o.shipping.pincode}
                            </div>
                          </div>
                          {o.notes && <div className="mt-3 text-sm"><span className="font-bold">Notes:</span> {o.notes}</div>}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-[#595959]">No orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminOrders;
