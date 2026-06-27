# Verve & Vanity — Product Requirements Document

## Original problem statement
"Hi can u build an online app for me e commerce app where I can sell stuffs related to girls — sell quick gym healthy snacks"

## User choices (Feb 2026)
- Categories: Both — Girls fashion/beauty/accessories AND healthy gym snacks (combined lifestyle store)
- Payments: Razorpay (MOCKED in current build — demo mode, ready for real keys)
- Auth: Guest checkout only (no shopper login)
- Admin panel: yes (password-gated)
- Brand vibe: blended pastel + bold girl-power + clean wellness — neo-brutalist pastel design

## Architecture
- React 19 SPA + React Router 7 routes (/, /shop, /shop/:category, /product/:id, /checkout, /order-success/:id, /admin/login, /admin, /admin/products, /admin/orders)
- FastAPI backend, all routes prefixed `/api`
- MongoDB collections: `products`, `orders`
- Admin gate: simple bearer token issued by POST /api/admin/login (default password `admin123` from env `ADMIN_PASSWORD`)

## Personas
- **Shopper** — browses combined catalog, adds to cart (localStorage), checks out as guest with COD or mocked Razorpay
- **Store owner / admin** — signs in at /admin, manages products (CRUD), views orders + updates status, sees revenue & catalog stats

## What's been implemented — Feb 2026
- 12 auto-seeded products (6 fashion + 6 snacks) with real Unsplash imagery
- Storefront: animated hero, marquee banner, value props, fashion & snacks featured grids, full shop page with category filter + search + sort, product detail page with quantity stepper, cart drawer with localStorage persistence, guest checkout (Razorpay DEMO + COD), order success page with full receipt
- Admin: password login, dashboard stats (products / orders / paid / revenue / recent orders / catalog breakdown bars), full product CRUD modal, orders table with status dropdown + expandable order details
- 20/20 backend tests pass; all critical frontend flows tested green

## P0 features remaining
- Plug in real Razorpay keys (uncomment SDK + signature verify) when user is ready

## P1 backlog
- Discount/coupon codes (e.g. GLOW10 banner is currently cosmetic)
- Multiple product images / gallery on detail page
- Email confirmation to customer (Resend integration)
- Inventory tracking (low-stock alerts)

## P2 backlog
- Customer accounts + order history
- Wishlist
- Reviews & ratings (real, not seeded)
- Admin: delete/cancel orders, export CSV
- SEO meta + sitemap, OG cards
