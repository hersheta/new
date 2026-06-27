import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ShoppingBag, IndianRupee, TrendingUp, ArrowRight } from "lucide-react";
import { api, inr } from "../lib/api";

const StatCard = ({ icon: Icon, label, value, accent = "bg-[#FFE5EC]", testId }) => (
  <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-5 shadow-[4px_4px_0_#1C1C1C]" data-testid={testId}>
    <div className={`w-11 h-11 rounded-full ${accent} border-2 border-[#1C1C1C] flex items-center justify-center mb-4`}>
      <Icon className="w-5 h-5" strokeWidth={2.5} />
    </div>
    <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">{label}</div>
    <div className="font-heading font-black text-3xl mt-1">{value}</div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/admin/stats").then((res) => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading font-black text-4xl md:text-5xl tracking-tighter">Dashboard</h1>
        <p className="text-[#595959] mt-1">Snapshot of your glow-up empire.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-10">
        <StatCard icon={Package} label="Total products" value={stats?.products_count ?? "—"} accent="bg-[#C8B6FF]" testId="stat-products" />
        <StatCard icon={ShoppingBag} label="Total orders" value={stats?.orders_count ?? "—"} accent="bg-[#A7E8D0]" testId="stat-orders" />
        <StatCard icon={TrendingUp} label="Paid orders" value={stats?.paid_orders ?? "—"} accent="bg-[#FFE5EC]" testId="stat-paid" />
        <StatCard icon={IndianRupee} label="Revenue" value={stats ? inr(stats.revenue) : "—"} accent="bg-[#FF4D6D]" testId="stat-revenue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 shadow-[4px_4px_0_#1C1C1C]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-black text-xl">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-bold uppercase tracking-widest text-[#FF4D6D] hover:underline inline-flex items-center gap-1" data-testid="recent-orders-view-all">
              View all <ArrowRight className="w-3.5 h-3.5" strokeWidth={3} />
            </Link>
          </div>
          {!stats || stats.recent_orders.length === 0 ? (
            <div className="text-[#595959] text-sm py-6 text-center">No orders yet.</div>
          ) : (
            <div className="space-y-3">
              {stats.recent_orders.map((o) => (
                <div key={o.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 border-2 border-[#1C1C1C] rounded-xl" data-testid={`recent-order-${o.id}`}>
                  <div>
                    <div className="font-heading font-bold">{o.order_number}</div>
                    <div className="text-xs text-[#595959]">{o.shipping.full_name} · {o.items.length} items</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full border-2 border-[#1C1C1C] ${o.payment_status === "paid" ? "bg-[#A7E8D0]" : "bg-[#FFE5EC]"}`}>
                      {o.payment_status}
                    </span>
                    <div className="font-heading font-black text-lg">{inr(o.total)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 shadow-[4px_4px_0_#1C1C1C]">
          <h2 className="font-heading font-black text-xl mb-4">Catalog breakdown</h2>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold">Fashion & beauty</span>
                <span className="font-heading font-black">{stats?.fashion_count ?? 0}</span>
              </div>
              <div className="w-full h-3 rounded-full border-2 border-[#1C1C1C] bg-white overflow-hidden">
                <div className="h-full bg-[#C8B6FF]" style={{ width: `${stats && stats.products_count ? (stats.fashion_count / stats.products_count) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold">Healthy snacks</span>
                <span className="font-heading font-black">{stats?.snacks_count ?? 0}</span>
              </div>
              <div className="w-full h-3 rounded-full border-2 border-[#1C1C1C] bg-white overflow-hidden">
                <div className="h-full bg-[#A7E8D0]" style={{ width: `${stats && stats.products_count ? (stats.snacks_count / stats.products_count) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
          <Link to="/admin/products" className="vv-btn-primary w-full justify-center mt-6" data-testid="dashboard-manage-products-btn">
            Manage products
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
