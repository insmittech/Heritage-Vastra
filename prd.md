# Heritage Vastra — Product Requirements Document (PRD)

- **Product:** Heritage Vastra
- **Document status:** Initial draft — confirm open decisions with the business
- **Product type:** Full-stack fashion e-commerce website
- **Brand line:** Tradition Woven Into Elegance.

## 1. Vision

Build a premium online destination for Indian ethnic fashion, centred on Chaniya Choli designs, traditional jackets, and traditional jewellery. The experience should make traditional craft easy to discover and purchase through a polished, trustworthy, mobile-first store.

## 2. Problem and opportunity

Customers looking for distinctive traditional outfits need a clear way to explore styles, compare product details, understand sizing, and purchase confidently. A well-organised store can present craft-led collections and support both ready-made and made-to-order products if the business confirms those models.

## 3. Goals

- Present the brand as a credible premium Indian ethnic-fashion label.
- Organise the catalogue around the supplied product styles.
- Make product imagery, sizing, colour, availability, and customisation information clear.
- Support product discovery, cart, checkout, and order tracking.
- Give authorised staff an admin system to manage products, variants, stock, and orders.
- Build a scalable foundation for additional markets and currencies when confirmed.

## 4. Non-goals for initial release

- Marketplace or multi-vendor selling.
- Social network/community features.
- AI stylist or virtual try-on unless separately scoped.
- Loyalty points or subscription plans.
- ERP/accounting integration unless required by the business.
- Native mobile apps; the initial product is a responsive website.

## 5. Target users

### Shopper

Wants to discover traditional outfits, view reliable photos and details, select the right size/colour, understand delivery and returns, and place an order confidently.

### Custom-order shopper

Where enabled, wants to submit measurements and design preferences with clear instructions and confirmation.

### Store administrator

Needs to add/edit/archive products, manage variants and stock, upload imagery, and process orders.

### Fulfilment/support staff

Needs accurate order details, customer delivery information, selected customisations, and order status.

## 6. Product taxonomy

### A. Chaniya Choli

1. Kutchi Mirror Work Chaniya Choli
2. Bandhani Chaniya Choli
3. Patchwork Chaniya Choli
4. Leheriya Chaniya Choli
5. Gamthi Work Chaniya Choli
6. Ajrakh Print Chaniya Choli
7. Ruffle Chaniya Choli
8. Umbrella Cut Chaniya Choli
9. Double Layer Chaniya Choli
10. Peplum Style Chaniya Choli
11. Cape Style Chaniya Choli
12. Indo-Western Chaniya Choli
13. Frill Work Chaniya Choli
14. Floral Print Chaniya Choli
15. Gota Patti Chaniya Choli
16. Zari Work Chaniya Choli

### B. Traditional Jackets

A dedicated collection. Product subcategories can be added when the catalogue is supplied.

### C. Traditional Jewellery

A dedicated collection. Product subcategories can be added when the catalogue is supplied.

A product may have a primary category and additional style tags. Do not force every design detail into a separate top-level navigation item.

## 7. Core user journeys

### Journey 1: Browse and purchase

Home → collection → filters → product detail → select variant → add to cart → checkout → payment → order confirmation.

### Journey 2: Custom garment (if enabled)

Product detail → choose custom option → read measurement guidance → submit required measurements/preferences → review selections in cart → checkout → order confirmation.

### Journey 3: Returning customer

Login → account → order history → order detail/status.

### Journey 4: Admin product management

Admin login → products → create/edit product → upload images → add variants/prices/stock → publish → verify storefront.

### Journey 5: Order fulfilment

Admin login → orders → inspect payment and item snapshots → update fulfilment status → customer can view updated status.

## 8. Functional requirements

Priority: **P0** required for transactional launch; **P1** important; **P2** later enhancement.

### Storefront and navigation

- **P0:** Responsive home page, header, navigation, footer.
- **P0:** Browse Chaniya Choli, Traditional Jackets, and Traditional Jewellery.
- **P0:** Product listing with pagination or incremental loading.
- **P1:** Search, filters, and sorting.
- **P1:** Featured collections, new arrivals, and best sellers based on admin-configured or real sales data.

### Product detail

- **P0:** Product name, description, price, images, category, and availability.
- **P0:** Variant selection where variants exist.
- **P0:** Prevent purchase of unavailable variants.
- **P1:** Image zoom/gallery, size guide, care and material details when supplied.
- **P1:** Related products.
- **P1:** Product customisation when enabled and defined by business rules.

### Customer account

- **P0:** Secure authentication if accounts are required for selected checkout model.
- **P1:** Profile, saved addresses, order history.
- **P1:** Wishlist.

### Cart and checkout

- **P0:** Add, remove, and update cart items.
- **P0:** Show item options and transparent totals.
- **P0:** Server-side price, discount, stock, shipping, and tax validation.
- **P0:** Secure payment provider integration.
- **P0:** Order confirmation and persisted order.
- **P1:** Guest checkout, subject to business decision.
- **P1:** Coupon codes.

### Admin

- **P0:** Admin authentication and role-protected APIs.
- **P0:** Create, edit, publish/unpublish, and archive products.
- **P0:** Manage product categories, images, variants, and stock.
- **P0:** View and manage orders.
- **P1:** Dashboard metrics, coupons, homepage content, customer lookup, inventory history.

### Operations

- **P0:** Payment webhook verification and idempotency.
- **P0:** Error handling and audit-friendly logs.
- **P1:** Transactional email notifications.
- **P1:** SEO metadata and product structured data.

## 9. Product data requirements

Each sellable product should have:

- Name, slug, SKU, category, style tags.
- Accurate description.
- Price and currency.
- Product images and descriptive alt text.
- Variant data (size, colour, SKU, stock, price override where relevant).
- Availability status.
- Ready-made or made-to-order flag, once business model is confirmed.
- Verified material, craft, care, origin, and lead-time information where available.
- Customisation schema where applicable.

Do not publish placeholder prices, fake reviews, unverified fabric/craft claims, or invented delivery times.

## 10. Business rules

- Backend is the source of truth for product prices, stock, discounts, taxes, shipping, and order status.
- An order stores immutable snapshots of product names, options, and prices.
- Inventory must not be oversold; use transactional stock reservation/decrement logic.
- Payment success is confirmed by verified provider response/webhook, not a client redirect alone.
- Payment webhook handling must be idempotent.
- Admin-only actions require server-side role authorization.
- Product archival must preserve historical order references.
- Custom measurements/options must be validated and attached to the correct order item.
- Currency, tax, shipping, returns, and delivery promises must follow confirmed business policy.

## 11. UX and visual requirements

The experience follows the Heritage Vastra design system:

- Warm ivory, paper, deep maroon, antique gold, and charcoal.
- Editorial serif headlines with readable sans-serif UI text.
- Minimalist layout with generous whitespace.
- Rich, authentic product imagery.
- Bento Grid for selected collection/editorial storytelling.
- Glass/Liquid Glass only for limited overlays and navigation accents.
- Tactile skeuomorphic details only for relevant selectors and feedback.
- Maximalist visual richness belongs primarily in textile/product photography, not in every UI component.
- Subtle, purposeful motion; no motion that blocks shopping tasks.
- Responsive and accessible on mobile, tablet, and desktop.

## 12. Non-functional requirements

- **Accessibility:** Target WCAG 2.2 AA for core shopping and admin flows.
- **Performance:** Responsive images, lazy loading, code splitting, caching, and Core Web Vitals measurement.
- **Security:** Secure authentication, server-side authorization, input validation, HTTPS, safe secret handling, webhook verification.
- **Reliability:** Database backups, error monitoring, graceful payment failure handling.
- **SEO:** Semantic HTML, metadata, canonical URLs, sitemap, robots rules, valid product structured data.
- **Maintainability:** Modular code, typed API contracts, migrations, automated tests, documented setup.
- **Privacy:** Collect only necessary customer data; define retention, consent, and privacy notices appropriate to launch markets.

## 13. Success measures

Instrument and review:

- Product-list to product-detail click-through.
- Add-to-cart rate.
- Checkout completion rate.
- Payment success/failure rate.
- Search with no-results rate.
- Product page performance and Core Web Vitals.
- Order cancellation/return reasons when data becomes available.
- Admin time to create/update a product and process an order.

Set numeric targets after baseline data exists; do not fabricate benchmarks.

## 14. Risks and mitigations

| Risk                                       | Mitigation                                                  |
| ------------------------------------------ | ----------------------------------------------------------- |
| Unclear launch countries/currencies        | Confirm before tax/payment implementation                   |
| Incorrect sizing or custom measurements    | Provide verified size/measurement guides and validation     |
| Product imagery inconsistent or misleading | Establish photo standards and label editorial imagery       |
| Overselling stock                          | Server-side transactional inventory handling                |
| Payment webhook duplication                | Signature verification and idempotency                      |
| Excessive visual effects slow the store    | Limit effects, lazy-load, test on mobile, provide fallbacks |
| Unverified craft/material claims           | Publish only business-verified product information          |

## 15. Open questions

1. Launch market: India, UK, both, or worldwide?
2. Currency: INR, GBP, or both? Which currencies will be charged and settled?
3. Product fulfilment: ready-made, made-to-order, or both?
4. Customisation: size/colour only, or measurements and blouse design too?
5. Payment provider(s) for each market?
6. Shipping countries, courier, rates, delivery estimates, and free-shipping rules?
7. Returns, exchanges, cancellations, and custom-order policy?
8. Product catalogue: initial SKUs, prices, stock, sizes, colours, materials, and images?
9. Guest checkout or account required?
10. Admin roles: owner only, or separate product/order staff?

## 16. Definition of done for transactional MVP

- Customer can browse active products and view accurate details.
- Customer can select valid variants and add them to cart.
- Server recalculates price and availability at checkout.
- Payment is processed through a confirmed provider without storing card data.
- Verified payment confirmation creates/updates the order exactly once.
- Customer receives an order confirmation and can access order details.
- Admin can manage products, variants, stock, and orders securely.
- Core flows pass automated tests and accessibility checks.
- Shipping, tax, returns, privacy, and contact information are approved and published.
