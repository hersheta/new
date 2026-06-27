import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock, ArrowLeft } from "lucide-react";
import { api, setAdminToken } from "../lib/api";
import { toast } from "sonner";

const AdminLogin = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/admin/login", { password });
      setAdminToken(res.data.token);
      toast.success("Welcome back, boss");
      navigate("/admin");
    } catch (err) {
      toast.error("Invalid password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFE5EC] p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest mb-6 hover:text-[#FF4D6D]" data-testid="admin-back-home">
          <ArrowLeft className="w-4 h-4" strokeWidth={2.5} /> Back to store
        </Link>
        <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl p-8 shadow-[6px_6px_0_#1C1C1C]">
          <div className="w-14 h-14 rounded-full bg-[#FF4D6D] border-2 border-[#1C1C1C] flex items-center justify-center mb-5 shadow-[3px_3px_0_#1C1C1C]">
            <Lock className="w-6 h-6 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="font-heading font-black text-3xl tracking-tighter">Admin portal</h1>
          <p className="text-[#595959] mt-2">Manage products, orders & the whole vibe.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="password"
              placeholder="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="vv-input"
              required
              data-testid="admin-password-input"
            />
            <button type="submit" disabled={loading} className="vv-btn-primary w-full justify-center" data-testid="admin-login-btn">
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="text-[10px] uppercase tracking-widest text-[#595959] mt-6 font-bold">
            Authorized access only. Session expires after 8 hours.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
