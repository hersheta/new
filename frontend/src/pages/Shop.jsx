import React, { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";

const Shop = () => {
  const { category } = useParams();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("popular");

  useEffect(() => {
    const params = {};
    if (category) params.category = category;
    api.get("/products", { params }).then((res) => setProducts(res.data)).catch(() => {});
  }, [category]);

  const filtered = useMemo(() => {
    let list = products;
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(s) ||
          p.sub_category.toLowerCase().includes(s) ||
          p.description.toLowerCase().includes(s)
      );
    }
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, search, sort]);

  const heading = !category
    ? "Shop everything"
    : category === "fashion"
    ? "Fashion, beauty & accessories"
    : "Healthy gym snacks";

  const subheading = !category
    ? "Browse the full edit — fashion, beauty and clean-fuel snacks."
    : category === "fashion"
    ? "Jewelry, activewear, beauty and the prettiest little bags."
    : "Protein bars, energy bites, shakes & latte rituals.";

  return (
    <div className="py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="mb-8">
          {category && (
            <span className={category === "fashion" ? "vv-badge-fashion" : "vv-badge-wellness"}>
              {category === "fashion" ? "Fashion" : "Wellness"}
            </span>
          )}
          <h1 className="font-heading font-black text-4xl md:text-6xl tracking-tighter mt-3">{heading}</h1>
          <p className="mt-3 text-lg text-[#595959] max-w-2xl">{subheading}</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/shop"
              className={`vv-pill ${!category ? "vv-pill-active" : ""}`}
              data-testid="filter-all"
            >
              All
            </Link>
            <Link
              to="/shop/fashion"
              className={`vv-pill ${category === "fashion" ? "vv-pill-active" : ""}`}
              data-testid="filter-fashion"
            >
              Fashion
            </Link>
            <Link
              to="/shop/snacks"
              className={`vv-pill ${category === "snacks" ? "vv-pill-active" : ""}`}
              data-testid="filter-snacks"
            >
              Snacks
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#595959]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products"
                className="vv-input pl-9 w-full md:w-64"
                data-testid="shop-search-input"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="vv-input w-auto"
              data-testid="shop-sort-select"
            >
              <option value="popular">Most loved</option>
              <option value="low">Price: low → high</option>
              <option value="high">Price: high → low</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border-2 border-dashed border-[#1C1C1C] rounded-2xl p-12 text-center">
            <h3 className="font-heading font-black text-2xl">No products yet</h3>
            <p className="text-[#595959] mt-2">Try a different search or category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
            {filtered.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Shop;
