import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit3, X } from "lucide-react";
import { api, inr } from "../lib/api";
import { toast } from "sonner";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "fashion",
  sub_category: "",
  image_url: "",
  badge: "",
  in_stock: true,
};

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // product object or null
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = () => {
    api.get("/products").then((res) => setProducts(res.data)).catch(() => {});
  };
  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      category: p.category,
      sub_category: p.sub_category,
      image_url: p.image_url,
      badge: p.badge || "",
      in_stock: p.in_stock,
    });
    setShowForm(true);
  };

  const update = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: val }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: parseFloat(form.price),
      badge: form.badge || null,
    };
    try {
      if (editing) {
        await api.put(`/products/${editing.id}`, payload);
        toast.success("Product updated");
      } else {
        await api.post("/products", payload);
        toast.success("Product created");
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error("Save failed");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success("Product deleted");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-heading font-black text-4xl md:text-5xl tracking-tighter">Products</h1>
          <p className="text-[#595959] mt-1">{products.length} item{products.length !== 1 ? "s" : ""} in catalog.</p>
        </div>
        <button onClick={openCreate} className="vv-btn-primary" data-testid="admin-create-product-btn">
          <Plus className="w-4 h-4" strokeWidth={3} /> New product
        </button>
      </div>

      <div className="bg-white border-2 border-[#1C1C1C] rounded-2xl overflow-hidden shadow-[4px_4px_0_#1C1C1C]">
        <table className="min-w-full">
          <thead className="bg-[#FFE5EC] border-b-2 border-[#1C1C1C] text-left text-xs uppercase tracking-widest font-bold">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4 hidden md:table-cell">Category</th>
              <th className="p-4 hidden md:table-cell">Price</th>
              <th className="p-4 hidden lg:table-cell">Stock</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-[#1C1C1C]/10 hover:bg-[#FFE5EC]/50" data-testid={`admin-product-row-${p.id}`}>
                <td className="p-4 flex items-center gap-3">
                  <img src={p.image_url} alt={p.name} className="w-12 h-12 object-cover rounded-lg border-2 border-[#1C1C1C]" />
                  <div>
                    <div className="font-heading font-bold leading-tight">{p.name}</div>
                    <div className="text-xs text-[#595959]">{p.sub_category}</div>
                  </div>
                </td>
                <td className="p-4 hidden md:table-cell">
                  <span className={p.category === "fashion" ? "vv-badge-fashion" : "vv-badge-wellness"}>
                    {p.category}
                  </span>
                </td>
                <td className="p-4 hidden md:table-cell font-heading font-black">{inr(p.price)}</td>
                <td className="p-4 hidden lg:table-cell">
                  <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full border-2 border-[#1C1C1C] ${p.in_stock ? "bg-[#A7E8D0]" : "bg-[#FFE5EC]"}`}>
                    {p.in_stock ? "In stock" : "Out"}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button onClick={() => openEdit(p)} className="w-9 h-9 rounded-full bg-white border-2 border-[#1C1C1C] flex items-center justify-center hover:bg-[#FFE5EC]" data-testid={`admin-edit-${p.id}`} aria-label="Edit">
                      <Edit3 className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="w-9 h-9 rounded-full bg-white border-2 border-[#1C1C1C] flex items-center justify-center hover:bg-[#FF4D6D] hover:text-white" data-testid={`admin-delete-${p.id}`} aria-label="Delete">
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-[#595959]">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="admin-product-form">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <form onSubmit={handleSave} className="relative bg-white border-2 border-[#1C1C1C] rounded-2xl p-6 md:p-8 w-full max-w-2xl shadow-[8px_8px_0_#1C1C1C] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading font-black text-2xl">{editing ? "Edit product" : "New product"}</h2>
              <button type="button" onClick={() => setShowForm(false)} className="w-9 h-9 rounded-full bg-white border-2 border-[#1C1C1C] flex items-center justify-center hover:bg-[#FFE5EC]" data-testid="admin-form-close">
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="vv-input md:col-span-2" placeholder="Product name" value={form.name} onChange={update("name")} required data-testid="form-name" />
              <textarea className="vv-input md:col-span-2" placeholder="Description" rows={4} value={form.description} onChange={update("description")} required data-testid="form-description" />
              <input className="vv-input" type="number" step="0.01" placeholder="Price (INR)" value={form.price} onChange={update("price")} required data-testid="form-price" />
              <select className="vv-input" value={form.category} onChange={update("category")} data-testid="form-category">
                <option value="fashion">Fashion</option>
                <option value="snacks">Snacks</option>
              </select>
              <input className="vv-input" placeholder="Sub-category (e.g. Jewelry)" value={form.sub_category} onChange={update("sub_category")} required data-testid="form-subcategory" />
              <input className="vv-input" placeholder="Badge (NEW, BESTSELLER...)" value={form.badge} onChange={update("badge")} data-testid="form-badge" />
              <input className="vv-input md:col-span-2" placeholder="Image URL" value={form.image_url} onChange={update("image_url")} required data-testid="form-image" />
              <label className="flex items-center gap-2 md:col-span-2">
                <input type="checkbox" checked={form.in_stock} onChange={update("in_stock")} className="accent-[#FF4D6D] w-4 h-4" data-testid="form-instock" />
                <span className="font-bold text-sm">In stock</span>
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 mt-6">
              <button type="button" onClick={() => setShowForm(false)} className="vv-btn-secondary" data-testid="form-cancel">Cancel</button>
              <button type="submit" className="vv-btn-primary" data-testid="form-save">{editing ? "Update" : "Create"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
