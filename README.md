# Heritage Vastra

> _Tradition Woven Into Elegance._

Full-stack luxury Indian ethnic-fashion e-commerce platform built with **React + Vite + TypeScript + Tailwind CSS**, **Node.js + Express + TypeScript**, and **PostgreSQL + Prisma ORM**.

---

## Implemented Architecture & Features

- **Customer Storefront (`/` & `/shop`):** Editorial hero, Bento Grid categories (16 Chaniya Choli styles, Traditional Jackets, Traditional Jewellery), Featured / New Arrivals / Best Sellers / Trending highlights, Tactile Craft Stories, Studio Lookbook, consent-aware Newsletter, live search modal, currency display toggle (`INR ₹` / `GBP £`), and faceted Amazon/Flipkart-style search/filtering/sorting.
- **Product Detail Page (`/product/:slug`):** Multi-image gallery with hover zoom, full-screen lightbox, size/colour variant selection, stock guards, optional Chaniya Choli custom measurements, Size & Measurement Guide, Frequently Bought Together bundle, Related Products ("You May Also Like"), and Verified-Purchase Reviews with photo uploads, star breakdown, helpful votes, and report moderation.
- **Cart, Wishlist & Checkout (`/cart`, `/wishlist`, `/checkout`):** Guest & authenticated cart/wishlist with automatic merge on login, coupon validation, server-authoritative pricing/shipping/tax calculation, transactional stock reservation, and signature-verified idempotent payment webhooks (test-mode gateway + Stripe/Razorpay adapter).
- **Customer Account (`/account`, `/account/orders/:orderNumber`):** Profile & password management, saved addresses, visual 7-step order tracking timeline, courier tracking, printable invoice, cancellations, return requests, notifications, and support tickets.
- **Admin Dashboard (`/admin`):** Real DB overview metrics & 14-day revenue chart, low-stock alerts, Product CRUD + safe archival + multi-image upload/reorder, Category CRUD, Inventory adjustments + movement log, Order management across all 11 statuses + courier tracking, Customer management, Review moderation + replies, Coupons, Banners, and Support tickets.
- **Super Admin Console (`/super-admin`):** Strictly `SUPER_ADMIN`-protected owner control plane for Admin creation/suspension/deactivation, granular permissions, payments & refunds, CSV sales report export, `AdminAuditLog` trail, and website/shipping/payment settings.

---

## Connecting Your Serverbyt PostgreSQL Database

Add a `backend/.env` file (starting from `.env.example`) with your Serverbyt PostgreSQL connection string:

```env
DATABASE_URL="postgresql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:<DB_PORT>/<DB_NAME>?sslmode=require"
AUTH_COOKIE_SECRET="<32+ character random secret>"
PAYMENT_WEBHOOK_SECRET="<random webhook secret>"
```

Then apply the Prisma migration, seed the sample development catalogue, and securely provision your initial Super Admin account:

```bash
npm install
npm --workspace=backend run db:generate
npm --workspace=backend run db:deploy
npm --workspace=backend run db:seed

# Provision initial Super Admin securely via env vars (never uses hardcoded default credentials):
SUPER_ADMIN_EMAIL="owner@yourdomain.com" \
SUPER_ADMIN_PASSWORD="your-strong-12plus-char-password" \
npm --workspace=backend run admin:provision
```

---

## Running & Testing Locally

```bash
# Run frontend (http://localhost:5173) and backend (http://localhost:4000)
npm run dev

# Verification checks
npm run format:check
npm run typecheck
npm run lint
npm run build
npm test
```
