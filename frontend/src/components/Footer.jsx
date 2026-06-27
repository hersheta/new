import React from "react";
import { Link } from "react-router-dom";
import { Instagram, Heart, Sparkles } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-[#1C1C1C] text-white border-t-2 border-[#1C1C1C] mt-16">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#FF4D6D] border-2 border-white flex items-center justify-center">
              <span className="font-heading font-black text-white text-lg">V</span>
            </div>
            <div className="font-heading font-black text-2xl">Verve & Vanity</div>
          </div>
          <p className="text-white/70 max-w-md leading-relaxed">
            The lifestyle shop for soft girls who lift. Fashion, beauty and clean-fuel snacks — all in one cart.
          </p>
          <div className="flex items-center gap-3 mt-6">
            <a href="#" className="w-10 h-10 rounded-full bg-white text-[#1C1C1C] flex items-center justify-center hover:bg-[#FF4D6D] hover:text-white transition-colors" data-testid="footer-instagram">
              <Instagram className="w-4 h-4" strokeWidth={2.5} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white text-[#1C1C1C] flex items-center justify-center hover:bg-[#FF4D6D] hover:text-white transition-colors" data-testid="footer-heart">
              <Heart className="w-4 h-4" strokeWidth={2.5} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white text-[#1C1C1C] flex items-center justify-center hover:bg-[#FF4D6D] hover:text-white transition-colors" data-testid="footer-sparkles">
              <Sparkles className="w-4 h-4" strokeWidth={2.5} />
            </a>
          </div>
        </div>

        <div>
          <div className="font-heading font-black uppercase text-sm tracking-widest mb-4">Shop</div>
          <ul className="space-y-2 text-white/80 text-sm">
            <li><Link to="/shop/fashion" className="hover:text-[#FF4D6D]">Fashion & Beauty</Link></li>
            <li><Link to="/shop/snacks" className="hover:text-[#FF4D6D]">Healthy Snacks</Link></li>
            <li><Link to="/shop" className="hover:text-[#FF4D6D]">All Products</Link></li>
          </ul>
        </div>

        <div>
          <div className="font-heading font-black uppercase text-sm tracking-widest mb-4">Support</div>
          <ul className="space-y-2 text-white/80 text-sm">
            <li><a href="#" className="hover:text-[#FF4D6D]">Shipping & Returns</a></li>
            <li><a href="#" className="hover:text-[#FF4D6D]">Contact Us</a></li>
            <li><Link to="/admin/login" className="hover:text-[#FF4D6D]" data-testid="footer-admin-link">Admin Portal</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-white/50 uppercase tracking-widest">
          <span>© {new Date().getFullYear()} Verve & Vanity. All rights reserved.</span>
          <span>Made with ♥ for fierce girls everywhere</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
