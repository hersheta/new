import React from "react";
import { Link } from "react-router-dom";
import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { inr } from "../lib/api";

const CartDrawer = () => {
  const {
    items,
    isOpen,
    setIsOpen,
    removeItem,
    updateQuantity,
    subtotal,
    shippingFee,
    total,
  } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" data-testid="cart-drawer">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        data-testid="cart-overlay"
      />
      <aside className="absolute inset-y-0 right-0 w-full max-w-md bg-white border-l-2 border-[#1C1C1C] flex flex-col shadow-[-8px_0_0_rgba(28,28,28,0.1)]">
        <div className="p-5 border-b-2 border-[#1C1C1C] flex items-center justify-between bg-[#FFE5EC]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" strokeWidth={2.5} />
            <h2 className="font-heading font-black text-xl">Your Cart</h2>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 rounded-full bg-white border-2 border-[#1C1C1C] flex items-center justify-center shadow-[3px_3px_0_#1C1C1C] hover:bg-[#FFE5EC]"
            data-testid="cart-close-btn"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-20 h-20 rounded-full bg-[#FFE5EC] border-2 border-[#1C1C1C] flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8" strokeWidth={2.5} />
              </div>
              <h3 className="font-heading font-black text-2xl mb-2">Cart is empty</h3>
              <p className="text-sm text-[#595959] mb-6">Time to treat yourself — fashion or fuel?</p>
              <button onClick={() => setIsOpen(false)} className="vv-btn-primary" data-testid="cart-keep-shopping-btn">
                Keep shopping
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product_id}
                className="flex gap-4 p-3 border-2 border-[#1C1C1C] rounded-2xl bg-white"
                data-testid={`cart-item-${item.product_id}`}
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-20 h-20 object-cover rounded-xl border-2 border-[#1C1C1C]"
                />
                <div className="flex-1 flex flex-col">
                  <div className="font-heading font-bold text-sm leading-tight line-clamp-2">{item.name}</div>
                  <div className="text-[#FF4D6D] font-heading font-black text-lg mt-1">
                    {inr(item.price * item.quantity)}
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-2 border-2 border-[#1C1C1C] rounded-full overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#FFE5EC]"
                        data-testid={`cart-decrement-${item.product_id}`}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={3} />
                      </button>
                      <span className="px-1 font-bold text-sm min-w-[24px] text-center" data-testid={`cart-qty-${item.product_id}`}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#FFE5EC]"
                        data-testid={`cart-increment-${item.product_id}`}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.product_id)}
                      className="text-[#595959] hover:text-[#FF4D6D]"
                      data-testid={`cart-remove-${item.product_id}`}
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t-2 border-[#1C1C1C] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#595959] font-bold">Subtotal</span>
              <span className="font-heading font-bold" data-testid="cart-subtotal">{inr(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#595959] font-bold">Shipping</span>
              <span className="font-heading font-bold">
                {shippingFee === 0 ? "FREE" : inr(shippingFee)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t-2 border-dashed border-[#1C1C1C]">
              <span className="font-heading font-black text-lg">Total</span>
              <span className="font-heading font-black text-2xl text-[#FF4D6D]" data-testid="cart-total">{inr(total)}</span>
            </div>
            <Link
              to="/checkout"
              onClick={() => setIsOpen(false)}
              className="vv-btn-primary w-full justify-center mt-2"
              data-testid="cart-checkout-btn"
            >
              Checkout
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              className="w-full text-sm font-bold text-[#595959] hover:text-[#1C1C1C] underline underline-offset-4 py-1"
              data-testid="cart-continue-shopping-btn"
            >
              Continue shopping
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
