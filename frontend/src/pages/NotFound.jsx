import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="py-24 text-center px-4">
    <div className="font-heading font-black text-7xl md:text-9xl text-[#FF4D6D] tracking-tighter">404</div>
    <h1 className="font-heading font-black text-3xl md:text-5xl mt-4">Lost in the glow</h1>
    <p className="text-[#595959] mt-3 max-w-md mx-auto">This page doesn&apos;t exist (yet). Head back home to keep shopping.</p>
    <Link to="/" className="vv-btn-primary mt-8 inline-flex" data-testid="notfound-home-btn">
      Take me home
    </Link>
  </div>
);

export default NotFound;
