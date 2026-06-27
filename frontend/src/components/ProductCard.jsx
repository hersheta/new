import React from "react";
import { Link } from "react-router-dom";
import { Plus, Star } from "lucide-react";
import { useCart } from "../context/CartContext";
import { inr } from "../lib/api";
import { toast } from "sonner";

const ProductCard = ({ product, index = 0 }) => {
  const { addItem } = useCart();

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    toast.success(`${product.name} added to cart`);
  };

  const badgeClass = product.category === "fashion" ? "vv-badge-fashion" : "vv-badge-wellness";

  return (
    <Link
      to={`/product/${product.id}`}
      className="vv-card flex flex-col vv-rise"
      style={{ animationDelay: `${(index % 4) * 0.07}s` }}
      data-testid={`product-card-${product.id}`}
    >
      <div className="aspect-[4/5] w-full border-b-2 border-[#1C1C1C] overflow-hidden bg-[#FFE5EC] relative">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-2 items-start">
          <span className={badgeClass}>{product.category === "fashion" ? "Fashion" : "Wellness"}</span>
          {product.badge && <span className="vv-badge-primary">{product.badge}</span>}
        </div>
      </div>
      <div className="p-4 md:p-5 flex flex-col flex-1">
        <div className="text-[10px] uppercase tracking-[0.2em] text-[#595959] font-bold mb-1">
          {product.sub_category}
        </div>
        <h3 className="font-heading font-bold text-lg md:text-xl text-[#1C1C1C] leading-tight line-clamp-2">
          {product.name}
        </h3>
        <div className="flex items-center gap-1 mt-2">
          <Star className="w-3.5 h-3.5 fill-[#FF4D6D] text-[#FF4D6D]" />
          <span className="text-xs font-bold">{product.rating?.toFixed?.(1) ?? "4.8"}</span>
          <span className="text-xs text-[#595959]">({product.reviews_count || 24})</span>
        </div>
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div className="font-heading font-black text-xl text-[#1C1C1C]" data-testid={`product-price-${product.id}`}>
            {inr(product.price)}
          </div>
          <button
            onClick={handleAdd}
            className="w-10 h-10 rounded-full bg-[#FF4D6D] text-white border-2 border-[#1C1C1C] flex items-center justify-center shadow-[3px_3px_0_#1C1C1C] hover:bg-[#C9184A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#1C1C1C] transition-all"
            data-testid={`product-add-btn-${product.id}`}
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="w-4 h-4" strokeWidth={3} />
          </button>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
