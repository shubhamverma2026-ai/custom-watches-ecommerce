# Custom Watches — Bespoke Wristwatch E-Commerce & CMS Platform

A customizable wristwatch e-commerce storefront and non-technical owner CMS built with **React, Vite, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage), and Firebase Hosting**.

## Design & Architecture Principles

- **Homepage Fidelity:** Strictly follows the Canva PDF reference layout (Burgundy `#7A1C1C` & Editorial Serif brand mark, centered search bar, utility icons, full-width Hero Banner carousel, `"EXPLORE THE COLLECTION DESIGNED FOR YOU"` dynamic gradient collection bands, `"DISCOVER YOUR STYLE"` wood-framed watch carousel, and dark gradient Footer). Optional testimonials remain hidden unless enabled by the owner.
- **Separated Discovery & Customization Flows:**
  - `/discover/:slug`: Showcases collection story, watch imagery, available modification groups, choices, and additional charges.
  - `/product/:slug`: Full product gallery and interactive watch customizer with live pricing and cart integration.
- **Database-Enforced Security:**
  - Strict Supabase RLS policies across all tables and Storage buckets.
  - Role escalation prevention trigger on `profiles` (normal users cannot promote themselves to `admin`; no public admin signup).
  - Server-side `place_order` RPC recalculating base + customization pricing and decrementing stock atomically.
  - Rate-limited, verified guest order lookup RPC for `/track-order`.
- **Owner-Friendly CMS (`/admin`):** Visual previews, drag-and-drop image uploads, intuitive controls, and confirmation dialogs.

## Local Development Setup

```bash
npm install
cp .env.example .env.local
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (anon/publishable key only)
npm run dev
```

## Available Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`dist/`)
- `npm run lint` — Run `oxlint`
- `npm run preview` — Preview production build locally

## Development Phase Status

- [x] **Phase 0:** Architecture, 20-table PostgreSQL schema, and implementation roadmap
- [x] **Phase 1:** Project foundation, Tailwind design tokens, routing, contexts, reusable UI primitives, responsive Navbar & Footer
- [x] **Phase 2:** Homepage implementation matching the Canva PDF
- [x] **Phase 3:** Customer pages (Discover More, Shop, Product Customizer, Cart, Checkout, Wishlist, Account, Track Order)
- [x] **Phase 4:** Supabase migrations, RLS policies, Storage buckets, RPCs, and seed data (`custom-watches` / `xnvkvjetdpghgkvatjcx`)
- [x] **Phase 5:** Owner Admin CMS Dashboard
- [x] **Phase 6:** Complete live Supabase integration (Storefront, Checkout RPC, Storage, Auth, and Admin CMS)
- [ ] **Phase 7:** Comprehensive QA & security audit (deferred at user request)
- [x] **Phase 8:** Firebase Hosting deployment (`custom-watches-store`)

## Environment Variables

Configure public Supabase credentials in `.env.local` (never commit `.env*.local` and **never** expose `service_role` or secret keys in frontend code):

```env
VITE_SUPABASE_URL=https://xnvkvjetdpghgkvatjcx.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

## Production Build & Firebase Hosting Deployment

```bash
npm run lint
npm run build
npx -y firebase-tools@latest deploy --only hosting --project custom-watches-store --non-interactive
```

Hosting configuration is defined in [firebase.json](file:///d:/Desktop/watches/firebase.json) with React Router SPA rewrites (`**` → `/index.html`), cache headers for hashed assets, and security headers.

## Custom Domain Setup (Future Use)

1. Open the [Firebase Hosting Console](https://console.firebase.google.com/project/custom-watches-store/hosting) for `custom-watches-store`.
2. Click **Add custom domain** and enter your domain (e.g., `customwatches.in` or `www.customwatches.in`).
3. Add the TXT verification record and A/CNAME DNS records provided by Firebase at your domain registrar.
4. Wait for SSL certificate provisioning (automatic via Firebase Hosting).
5. In Supabase Dashboard (**Authentication → URL Configuration**), add your custom domain to **Site URL** and **Redirect URLs**.
- [ ] **Phase 7:** Security, RLS, pricing, and responsive testing
- [ ] **Phase 8:** Firebase Hosting deployment configuration
