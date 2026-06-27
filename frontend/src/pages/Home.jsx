import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Zap, Heart, Truck } from "lucide-react";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";

const Home = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get("/products").then((res) => setProducts(res.data)).catch(() => {});
  }, []);

  const fashionFeatured = products.filter((p) => p.category === "fashion").slice(0, 4);
  const snackFeatured = products.filter((p) => p.category === "snacks").slice(0, 4);

  return (
    <div>
      {/* HERO */}
      <section className="border-b-2 border-[#1C1C1C]">
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[80vh]">
          {/* Left — copy */}
          <div className="px-6 md:px-12 lg:px-16 py-16 lg:py-24 flex flex-col justify-center">
            <div className="vv-rise">
              <span className="vv-pill vv-pill-active inline-block mb-6">New drop · February 2026</span>
            </div>
            <h1 className="font-heading text-5xl md:text-7xl lg:text-8xl font-black leading-[0.95] tracking-tighter vv-rise vv-rise-delay-1">
              Soft girl <span className="text-[#FF4D6D]">energy.</span><br />
              Strong girl <span className="bg-[#A7E8D0] inline-block px-2 -skew-x-3 border-2 border-[#1C1C1C]">fuel.</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-[#595959] max-w-xl font-medium vv-rise vv-rise-delay-2">
              Shop fashion, beauty, accessories and clean-fuel gym snacks — all in one fierce, feminine basket. Built for girls who lift, glow & glow up.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4 vv-rise vv-rise-delay-3">
              <Link to="/shop" className="vv-btn-primary" data-testid="hero-shop-all-btn">
                Shop everything <ArrowRight className="w-4 h-4" strokeWidth={3} />
              </Link>
              <Link to="/shop/snacks" className="vv-btn-secondary" data-testid="hero-shop-snacks-btn">
                Snack the glow
              </Link>
            </div>

            <div className="mt-12 flex items-center gap-8 vv-rise vv-rise-delay-3">
              <div>
                <div className="font-heading font-black text-3xl">10k+</div>
                <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">Happy girls</div>
              </div>
              <div className="w-px h-12 bg-[#1C1C1C]" />
              <div>
                <div className="font-heading font-black text-3xl">4.9★</div>
                <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">Avg rating</div>
              </div>
              <div className="w-px h-12 bg-[#1C1C1C]" />
              <div>
                <div className="font-heading font-black text-3xl">48hr</div>
                <div className="text-xs uppercase tracking-widest text-[#595959] font-bold">Free shipping</div>
              </div>
            </div>
          </div>

          {/* Right — split image collage */}
          <div className="relative grid grid-cols-2 grid-rows-2 border-l-0 lg:border-l-2 border-[#1C1C1C] min-h-[60vh] lg:min-h-full bg-[#FFE5EC]">
            <div className="relative overflow-hidden border-b-2 border-r-2 border-[#1C1C1C]">
              <img
                src="https://images.unsplash.com/photo-1609377375722-46264cf88939?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"
                alt="Activewear"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 vv-badge-fashion">Activewear</span>
            </div>
            <div className="relative overflow-hidden border-b-2 border-[#1C1C1C] bg-[#C8B6FF]">
              <img
                src="https://images.unsplash.com/photo-1631832725617-d28dbbb3a29a?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"
                alt="Jewelry"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 vv-badge-fashion">Jewelry</span>
            </div>
            <div className="relative overflow-hidden border-r-2 border-[#1C1C1C] bg-[#A7E8D0]">
              <img
                src="https://images.unsplash.com/photo-1554886729-fe8d4499a108?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"
                alt="Healthy snacks"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 vv-badge-wellness">Energy bites</span>
            </div>
            <div className="relative overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1621057621391-7ed446a24b41?crop=entropy&cs=srgb&fm=jpg&w=900&q=85"
                alt="Protein bars"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 vv-badge-wellness">Protein bars</span>
            </div>

            {/* Floating sticker */}
            <div className="absolute -bottom-6 -left-6 hidden md:flex w-32 h-32 rounded-full bg-[#FF4D6D] border-2 border-[#1C1C1C] shadow-[6px_6px_0_#1C1C1C] vv-float items-center justify-center text-white text-center p-3">
              <div>
                <div className="font-heading font-black text-2xl leading-none">10%</div>
                <div className="text-[10px] uppercase tracking-widest font-bold mt-1">code GLOW10</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE PROPS */}
      <section className="border-b-2 border-[#1C1C1C] bg-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Truck, label: "Free shipping over ₹999" },
            { icon: Heart, label: "Cruelty-free beauty" },
            { icon: Zap, label: "Clean protein, real ingredients" },
            { icon: Sparkles, label: "Hand-picked drops weekly" },
          ].map(({ icon: Icon, label }, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#FFE5EC] border-2 border-[#1C1C1C] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div className="font-heading font-bold text-sm md:text-base leading-tight">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FASHION SECTION */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <span className="vv-badge-fashion mb-3">Fashion · Beauty · Accessories</span>
              <h2 className="font-heading font-black text-4xl md:text-6xl tracking-tighter mt-3">
                Look good. <span className="text-[#FF4D6D]">Slay louder.</span>
              </h2>
            </div>
            <Link to="/shop/fashion" className="vv-btn-secondary" data-testid="home-view-fashion-btn">
              View all fashion <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {fashionFeatured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* DIVIDER BAND */}
      <section className="bg-[#1C1C1C] text-white border-t-2 border-b-2 border-[#1C1C1C] py-3 overflow-hidden">
        <div className="vv-marquee whitespace-nowrap">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-12 px-8 shrink-0 font-heading font-black uppercase tracking-widest text-sm">
              <span>★ Soft girls who lift</span>
              <span>★ Clean protein</span>
              <span>★ Pink lippie energy</span>
              <span>★ Strong girl fuel</span>
              <span>★ Verve & Vanity</span>
              <span>★ Soft girls who lift</span>
              <span>★ Clean protein</span>
            </div>
          ))}
        </div>
      </section>

      {/* SNACKS SECTION */}
      <section className="py-16 md:py-24 bg-[#FFFAF1]">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
            <div>
              <span className="vv-badge-wellness mb-3">Healthy gym snacks</span>
              <h2 className="font-heading font-black text-4xl md:text-6xl tracking-tighter mt-3">
                Fuel that <span className="bg-[#A7E8D0] inline-block px-2 -skew-x-3 border-2 border-[#1C1C1C]">tastes great.</span>
              </h2>
              <p className="mt-3 text-[#595959] font-medium max-w-md">
                High protein. Low sugar. Real ingredients. Stuff you&apos;d actually keep on your desk.
              </p>
            </div>
            <Link to="/shop/snacks" className="vv-btn-secondary" data-testid="home-view-snacks-btn">
              View all snacks <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {snackFeatured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 md:py-24">
        <div className="max-w-5xl mx-auto px-4 md:px-8 text-center">
          <h2 className="font-heading font-black text-4xl md:text-6xl tracking-tighter">
            Built for the <span className="text-[#FF4D6D]">soft girls</span> who lift.
          </h2>
          <p className="mt-4 text-lg text-[#595959] font-medium max-w-2xl mx-auto">
            One basket. Lip tints, leggings, protein bars, hoops, matcha — your whole glow-up era, delivered.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link to="/shop" className="vv-btn-primary" data-testid="cta-shop-now-btn">
              Shop the edit <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
