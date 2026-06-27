import React from "react";
import { Outlet, NavLink, useNavigate, Navigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag, LogOut, Sparkles } from "lucide-react";
import { setAdminToken } from "../lib/api";

const AdminLayout = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("vv_admin_token");

  if (!token) return <Navigate to="/admin/login" replace />;

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl font-heading font-bold text-sm transition-all ${
      isActive
        ? "bg-[#FF4D6D] text-white shadow-[3px_3px_0_#000]"
        : "text-white/80 hover:bg-white/10"
    }`;

  const logout = () => {
    setAdminToken(null);
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen flex bg-[#FFE5EC]">
      <aside className="w-64 bg-[#1C1C1C] text-white min-h-screen p-6 flex flex-col gap-2 sticky top-0 h-screen">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-full bg-[#FF4D6D] border-2 border-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-heading font-black text-lg leading-none">Verve & Vanity</div>
            <div className="text-[10px] uppercase tracking-widest text-white/60 font-bold">Admin</div>
          </div>
        </div>

        <NavLink to="/admin" end className={linkClass} data-testid="admin-nav-dashboard">
          <LayoutDashboard className="w-4 h-4" strokeWidth={2.5} /> Dashboard
        </NavLink>
        <NavLink to="/admin/products" className={linkClass} data-testid="admin-nav-products">
          <Package className="w-4 h-4" strokeWidth={2.5} /> Products
        </NavLink>
        <NavLink to="/admin/orders" className={linkClass} data-testid="admin-nav-orders">
          <ShoppingBag className="w-4 h-4" strokeWidth={2.5} /> Orders
        </NavLink>

        <div className="mt-auto pt-6 border-t border-white/10">
          <button onClick={logout} className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-white/80 hover:bg-white/10 transition-all font-heading font-bold text-sm" data-testid="admin-logout-btn">
            <LogOut className="w-4 h-4" strokeWidth={2.5} /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-10 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
