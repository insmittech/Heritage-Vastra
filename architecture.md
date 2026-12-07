# Heritage Vastra — Architecture

> Antigravity project guide. Keep this document aligned with the implementation as decisions change.

## 1. Product overview

Heritage Vastra is a premium Indian ethnic-fashion e-commerce store focused on Gujarati and Indian traditional clothing and accessories. The initial catalogue includes 16 Chaniya Choli styles, traditional jackets, and traditional jewellery.

**Brand positioning:** contemporary luxury rooted in Indian craft and heritage.  
**Brand line:** “Tradition Woven Into Elegance.”  
**Primary experience:** visual discovery, confident product selection, clear customisation, and a reliable checkout.

## 2. Architecture principles

- Build a responsive, accessible storefront first; add commerce and admin capabilities in deliberate phases.
- Keep the frontend, API, database, media storage, and payment provider responsibilities separate.
- Treat prices, stock, orders, discounts, and payment status as server-authoritative data.
- Never store card details or payment secrets in the application database.
- Make product options explicit and validated: size, colour, measurements, and made-to-order notes.
- Use reusable UI components and a single design-token source.
- Prefer progressive enhancement and restrained motion; core shopping tasks must work without animation.
- Do not invent products, prices, stock, shipping promises, policies, or customer reviews.

## 3. Proposed technology

| Layer          | Recommended choice                                                           | Responsibility                             |
| -------------- | ---------------------------------------------------------------------------- | ------------------------------------------ |
| Web client     | React + Vite + TypeScript                                                    | Storefront and admin UI                    |
| Styling        | Tailwind CSS + CSS variables                                                 | Responsive styling and design tokens       |
| Motion         | Motion for React; selected React Bits components                             | UI transitions and expressive details      |
| API            | Node.js + Express + TypeScript                                               | Business logic and REST endpoints          |
| Database       | PostgreSQL                                                                   | Persistent catalogue, users, carts, orders |
| ORM            | Prisma                                                                       | Typed database access and migrations       |
| Authentication | Secure session or JWT strategy with httpOnly cookies                         | Customer and admin authentication          |
| Media          | Cloudinary or compatible object storage                                      | Product and editorial images               |
| Payments       | Provider adapter (e.g. Stripe for GBP; provider supporting INR where needed) | Hosted/tokenised payment flow              |
| Validation     | Zod or equivalent                                                            | Request and form validation                |
| Testing        | Vitest, React Testing Library, Supertest, Playwright                         | Unit, API, and end-to-end coverage         |

**Important:** Confirm the actual launch markets and payment provider before implementing currency, tax, shipping, and payment rules. Multi-currency display is not the same as multi-currency settlement.

## 4. High-level system

```mermaid
flowchart TD
  C[Customer Browser] --> W[React Storefront]
  A[Admin Browser] --> W
  W --> API[Express REST API]
  API --> AUTH[Authentication & Authorization]
  API --> SVC[Catalogue / Cart / Order Services]
  SVC --> DB[(PostgreSQL)]
  SVC --> MEDIA[Cloudinary / Media Storage]
  SVC --> PAY[Payment Provider]
  PAY --> WH[Verified Payment Webhook]
  WH --> API
  API --> DB
```

## 5. Repository layout

```text
heritage-vastra/
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/
│       ├── assets/
│       ├── components/
│       │   ├── layout/
│       │   ├── navigation/
│       │   ├── product/
│       │   ├── forms/
│       │   └── feedback/
│       ├── features/
│       │   ├── catalogue/
│       │   ├── cart/
│       │   ├── wishlist/
│       │   ├── checkout/
│       │   ├── account/
│       │   └── admin/
│       ├── pages/
│       ├── services/
│       ├── hooks/
│       ├── styles/
│       └── types/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── categories/
│   │   │   ├── products/
│   │   │   ├── inventory/
│   │   │   ├── cart/
│   │   │   ├── wishlist/
│   │   │   ├── orders/
│   │   │   ├── payments/
│   │   │   ├── coupons/
│   │   │   └── content/
│   │   ├── lib/
│   │   └── server.ts
│   └── prisma/
│       ├── schema.prisma
│       └── migrations/
├── docs/
│   ├── architecture.md
│   ├── design.md
│   ├── phases.md
│   └── prd.md
├── .env.example
└── README.md
```

## 6. Domain model (initial)

- **User:** id, name, email, passwordHash (if password auth), role, createdAt.
- **Address:** userId, recipient, address lines, city, region, postal code, country, phone, default flag.
- **Category:** id, name, slug, parentId, description, image, active, sortOrder.
- **Product:** id, name, slug, description, categoryId, status, basePrice, currency, SKU, madeToOrder, featured.
- **ProductVariant:** id, productId, SKU, size, colour, priceOverride, stockQuantity, active.
- **ProductImage:** id, productId, URL, altText, sortOrder, isPrimary.
- **CustomisationOption:** productId, optionType, allowedValues, required, instructions. Avoid storing arbitrary unvalidated blobs.
- **Cart / CartItem:** user or guest cart; product/variant, quantity, selected options, price snapshot.
- **WishlistItem:** userId, productId.
- **Order / OrderItem:** customer, address snapshot, item/variant/options snapshot, totals, currency, status.
- **Payment:** orderId, provider, providerReference, amount, currency, status; no card data.
- **Coupon:** code, rules, start/end, usage limits, active.
- **InventoryMovement:** variantId, quantity delta, reason, reference, timestamp.
- **ContentBlock:** homepage hero, collection feature, editorial copy, promotional banner.

Store order item names, selected options, and prices as snapshots so historic orders do not change when catalogue data is edited.

## 7. API boundaries

Example REST routes (final contracts should be documented with OpenAPI):

```text
GET    /api/v1/categories
GET    /api/v1/products
GET    /api/v1/products/:slug
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/me
GET    /api/v1/cart
POST   /api/v1/cart/items
PATCH  /api/v1/cart/items/:itemId
DELETE /api/v1/cart/items/:itemId
GET    /api/v1/wishlist
POST   /api/v1/wishlist/:productId
DELETE /api/v1/wishlist/:productId
POST   /api/v1/checkout/session
GET    /api/v1/orders
GET    /api/v1/orders/:orderId

# Admin (role-protected)
POST   /api/v1/admin/products
PATCH  /api/v1/admin/products/:id
DELETE /api/v1/admin/products/:id
POST   /api/v1/admin/categories
PATCH  /api/v1/admin/categories/:id
GET    /api/v1/admin/orders
PATCH  /api/v1/admin/orders/:id/status
GET    /api/v1/admin/inventory
PATCH  /api/v1/admin/inventory/:variantId
```

Use pagination, filtering, sorting, consistent error shapes, rate limiting, and server-side authorization. Product deletion should normally be archival/deactivation when referenced by orders.

## 8. Security and reliability

- Hash passwords with Argon2id or bcrypt using current secure parameters.
- Use httpOnly, Secure, SameSite cookies where applicable; protect state-changing requests against CSRF.
- Enforce role checks on every admin endpoint, not only in the UI.
- Validate and sanitise all inputs; parameterise database access through Prisma.
- Verify payment webhook signatures and make webhook processing idempotent.
- Recalculate prices, discounts, shipping, and totals on the server at checkout.
- Use HTTPS, secure headers, rate limits, safe CORS allowlists, and secrets in environment variables.
- Do not commit `.env`; provide `.env.example` with placeholders only.
- Log operational events without logging passwords, tokens, or payment secrets.
- Back up the database and define restore procedures before launch.

## 9. Quality attributes

- Mobile-first responsive layout.
- Target WCAG 2.2 AA for core flows.
- Optimise image formats, responsive sizes, lazy loading, and caching.
- Keep motion lightweight; respect `prefers-reduced-motion`.
- Target strong Core Web Vitals; measure rather than assume.
- SEO: semantic HTML, unique titles/descriptions, canonical URLs, product structured data where valid.
- Test guest browsing, customer checkout, admin permissions, payment failure, stock race conditions, and webhook retries.

## 10. Open decisions

Do not hard-code these until confirmed:

1. Launch countries and shipping destinations.
2. Supported currencies and settlement currencies.
3. Payment provider(s).
4. Tax/VAT/GST and invoicing requirements.
5. Shipping providers, rates, free-shipping threshold, and return policy.
6. Ready-made vs made-to-order proportions and lead times.
7. Custom measurement workflow and whether staff approval is required.
8. Whether guest checkout is allowed.
