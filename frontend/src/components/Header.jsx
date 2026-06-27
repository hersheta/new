import React from "react";
import { Link, NavLink } from "react-router-dom";
import { ShoppingBag, Search, Menu } from "lucide-react";
import { useCart } from "../context/CartContext";

const Header = () => {
  const { count, setIsOpen } = useCart();

  const navLink = ({ isActive }) =>
    `font-heading font-bold text-sm uppercase tracking-widest px-2 py-1 transition-colors ${
      isActive ? "text-[#FF4D6D]" : "text-[#1C1C1C] hover:text-[#FF4D6D]"
    }`;

  return (
    <>
      {/* Marquee announcement */}
      <div className="bg-[#1C1C1C] text-white text-xs font-bold uppercase tracking-widest py-2 overflow-hidden">
        <div className="vv-marquee whitespace-nowrap">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center gap-12 px-8 shrink-0">
              <span>✦ Free shipping over ₹999</span>
              <span>✦ Fuel your glow — fashion + fitness in one cart</span>
              <span>✦ New drops every Friday</span>
              <span>✦ Use code GLOW10 for 10% off</span>
              <span>✦ Built for the soft girls & strong girls</span>
            </div>
          ))}
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-[#FFE5EC]/90 backdrop-blur-xl border-b-2 border-[#1C1C1C]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2" data-testid="brand-logo-link">
            <div className="w-10 h-10 rounded-full bg-[#FF4D6D] border-2 border-[#1C1C1C] flex items-center justify-center shadow-[3px_3px_0_#1C1C1C]">
              <span className="font-heading font-black text-white text-lg">V</span>
            </div>
            <div className="leading-none">
              <div className="font-heading font-black text-xl md:text-2xl tracking-tight">Verve & Vanity</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#595959] font-bold">fashion · fuel · fierce</div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <NavLink to="/" className={navLink} end data-testid="nav-home">Home</NavLink>
            <NavLink to="/shop" className={navLink} end data-testid="nav-shop">Shop All</NavLink>
            <NavLink to="/shop/fashion" className={navLink} data-testid="nav-fashion">Fashion</NavLink>
            <NavLink to="/shop/snacks" className={navLink} data-testid="nav-snacks">Snacks</NavLink>
          </nav>

          <div className="flex items-center gap-2 md:gap-3">
            <Link
              to="/shop"
              className="hidden md:inline-flex w-10 h-10 rounded-full bg-white border-2 border-[#1C1C1C] items-center justify-center shadow-[3px_3px_0_#1C1C1C] hover:bg-[#FFE5EC] transition-colors"
              data-testid="header-search-btn"
              aria-label="Search products"
            >
              <Search className="w-4 h-4" strokeWidth={2.5} />
            </Link>
            <button
              onClick={() => setIsOpen(true)}
              className="relative w-10 h-10 rounded-full bg-[#FF4D6D] border-2 border-[#1C1C1C] flex items-center justify-center shadow-[3px_3px_0_#1C1C1C] hover:bg-[#C9184A] transition-colors"
              data-testid="header-cart-btn"
              aria-label="Open cart"
            >
              <ShoppingBag className="w-4 h-4 text-white" strokeWidth={2.5} />
              {count > 0 && (
                <span
                  className="absolute -top-2 -right-2 min-w-[22px] h-[22px] rounded-full bg-white text-[#1C1C1C] text-xs font-black border-2 border-[#1C1C1C] flex items-center justify-center px-1"
                  data-testid="cart-count-badge"
                >
                  {count}
                </span>
              )}
            </button>
            <button
              className="lg:hidden w-10 h-10 rounded-full bg-white border-2 border-[#1C1C1C] flex items-center justify-center shadow-[3px_3px_0_#1C1C1C]"
              data-testid="header-menu-btn"
              aria-label="Open menu"
              onClick={() => {
                const el = document.getElementById("vv-mobile-menu");
                if (el) el.classList.toggle("hidden");
              }}
            >
              <Menu className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div id="vv-mobile-menu" className="hidden lg:hidden border-t-2 border-[#1C1C1C] bg-white">
          <div className="flex flex-col p-4 gap-2">
            <NavLink to="/" className={navLink} end data-testid="mobile-nav-home">Home</NavLink>
            <NavLink to="/shop" className={navLink} end data-testid="mobile-nav-shop">Shop All</NavLink>
            <NavLink to="/shop/fashion" className={navLink} data-testid="mobile-nav-fashion">Fashion</NavLink>
            <NavLink to="/shop/snacks" className={navLink} data-testid="mobile-nav-snacks">Snacks</NavLink>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;
