# Heritage Vastra — Implementation Phases

## Delivery approach

Build in small, reviewable increments. Every phase must leave the project runnable. Do not start payment integration or production deployment before the relevant business decisions and policies are confirmed.

## Phase 0 — Discovery and setup

**Goals**

- Confirm launch countries, currencies, payment providers, shipping, taxes, returns, stock model, and customisation rules.
- Confirm product data and authentic product photography.
- Create repository and environment configuration.

**Tasks**

- Create `frontend/` and `backend/` workspaces.
- Configure TypeScript, linting, formatting, and environment variables.
- Add `.env.example`; never commit secrets.
- Add README with setup commands.
- Create initial database and migration workflow.

**Acceptance**

- Fresh clone can install dependencies and run frontend/API locally.
- Environment requirements are documented.
- Open business decisions are tracked, not silently assumed.

## Phase 1 — Brand system and storefront shell

**Goals**

- Establish the Heritage Vastra visual identity and responsive shell.

**Tasks**

- Implement design tokens, typography, spacing, buttons, form controls, cards, and responsive container.
- Build header, navigation, search entry point, footer, announcement bar.
- Build home page with editorial hero and collection sections using placeholder-labelled imagery.
- Add loading, empty, and error states.

**Acceptance**

- Responsive across mobile/tablet/desktop.
- Keyboard navigation and visible focus work.
- No horizontal overflow.
- Reduced-motion preference is respected.

## Phase 2 — Catalogue and product discovery

**Goals**

- Make products browsable and discoverable.

**Tasks**

- Implement category and product listing pages.
- Add search, filters, sorting, pagination or incremental loading.
- Build product card and product detail gallery.
- Add size guide and variant selection.
- Seed categories and sample products with clearly marked sample data.

**Initial categories**

1. Chaniya Choli:
   - Kutchi Mirror Work
   - Bandhani
   - Patchwork
   - Leheriya
   - Gamthi Work
   - Ajrakh Print
   - Ruffle
   - Umbrella Cut
   - Double Layer
   - Peplum Style
   - Cape Style
   - Indo-Western
   - Frill Work
   - Floral Print
   - Gota Patti
   - Zari Work
2. Traditional Jackets
3. Traditional Jewellery

**Acceptance**

- Category pages show correct products.
- Filters and sorting work together.
- Product options are validated.
- Unavailable variants cannot be added to cart.

## Phase 3 — Backend catalogue and admin foundations

**Goals**

- Replace sample data with persistent, manageable catalogue data.

**Tasks**

- Define Prisma schema and migrations.
- Implement category, product, variant, image, and inventory APIs.
- Add authentication and role-based admin access.
- Build admin product/category CRUD and image upload.
- Add server-side validation and audit-friendly inventory updates.

**Acceptance**

- Admin can create, edit, archive, and manage products.
- Public API exposes only active/published products.
- Unauthorised users cannot access admin APIs.
- Stock changes are persisted and validated.

## Phase 4 — Cart, wishlist, and customer accounts

**Goals**

- Support a complete pre-checkout shopping journey.

**Tasks**

- Implement guest cart and/or authenticated cart based on confirmed policy.
- Add cart merge after login if supported.
- Implement wishlist.
- Add registration, login, logout, profile, addresses, and order history shell.
- Revalidate product price and availability on every cart/checkout operation.

**Acceptance**

- Cart persists according to chosen guest/account policy.
- Quantity and variant updates work.
- Wishlist is customer-specific.
- Price and stock are server-authoritative.

## Phase 5 — Customisation and made-to-order workflow

**Goals**

- Support the confirmed custom garment options without creating ambiguous orders.

**Tasks**

- Implement configurable options by product: standard sizes, colour, measurements, blouse design, notes.
- Add validation and clear measurement guidance.
- Capture customisation as an order-item snapshot.
- Add admin visibility and order review workflow.
- Display production lead time only when business-approved.

**Acceptance**

- Customer selections are visible in cart and order confirmation.
- Invalid/incomplete required measurements block checkout.
- Admin can view and process the selected options.
- Sensitive customer data is limited to what is operationally necessary.

## Phase 6 — Checkout and payments

**Goals**

- Provide a secure, reliable payment journey.

**Tasks**

- Confirm provider(s), supported countries, currencies, tax and shipping rules.
- Calculate totals on the server.
- Integrate hosted/tokenised payment checkout.
- Verify signed webhooks and implement idempotency.
- Handle success, cancellation, failure, refunds, and pending states.
- Send transactional order confirmation through a selected email provider.

**Acceptance**

- No card data is stored by Heritage Vastra.
- Tampered client totals are rejected.
- Duplicate webhooks do not duplicate orders or payments.
- Failed payments do not mark orders as paid.
- Test-mode end-to-end checkout passes.

## Phase 7 — Admin operations and content

**Goals**

- Enable day-to-day store operations.

**Tasks**

- Admin overview: orders, revenue summaries, low-stock alerts (based on real data).
- Order list/detail, status updates, fulfilment notes.
- Coupon management.
- Homepage banners and collection ordering.
- Customer support lookup with appropriate access controls.
- Inventory history.

**Acceptance**

- Admin actions are role-protected and validated.
- Order status transitions follow defined rules.
- Dashboard metrics reconcile with database records.

## Phase 8 — QA, security, SEO, and performance

**Tasks**

- Unit, API, integration, and Playwright end-to-end tests.
- Test payment failure, stock race conditions, coupon edge cases, and permission boundaries.
- Accessibility audit and keyboard-only testing.
- Optimise images, caching, bundle size, and Core Web Vitals.
- Add metadata, sitemap, robots rules, canonical URLs, and valid product structured data.
- Review privacy, cookie/consent, returns, shipping, and terms content with the business.

**Acceptance**

- Critical customer and admin journeys pass.
- No known critical/high security issues remain.
- No critical accessibility blockers in core flows.
- Performance is measured on representative mobile devices.

## Phase 9 — Deployment and launch

**Tasks**

- Provision production database and backups.
- Configure frontend and API hosting, domains, HTTPS, environment secrets.
- Configure media storage and payment production credentials.
- Run migrations and smoke tests.
- Configure monitoring, error reporting, uptime checks, and rollback plan.
- Soft launch with limited products/orders before wider promotion.

**Acceptance**

- Production checkout and webhook verification pass.
- Backups and restore process are verified.
- Admin access is restricted.
- Monitoring and incident ownership are documented.

## Release gates

- **MVP storefront:** Phases 0–2.
- **Manageable catalogue:** Phase 3.
- **Shopping MVP:** Phase 4.
- **Custom-order capability:** Phase 5.
- **Transactional store:** Phase 6.
- **Operational launch:** Phases 7–9.

## Antigravity agent working rules

1. Read `prd.md`, `design.md`, `architecture.md`, and `phases.md` before making changes.
2. Implement only the current phase unless asked to proceed.
3. Inspect the existing repository before creating or replacing files.
4. Do not overwrite working code or configuration without explaining the impact.
5. Keep TypeScript types, API contracts, database schema, and UI in sync.
6. Use real official docs for library APIs; do not invent component props or package commands.
7. Do not add dependencies without a clear need.
8. Run relevant tests, lint, and build after each meaningful change.
9. Report files changed, commands run, test outcomes, and remaining issues.
10. Ask before making irreversible data, payment, deployment, or account changes.
