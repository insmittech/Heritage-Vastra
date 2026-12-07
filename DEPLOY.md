# Heritage Vastra — Deployment Guide

## 1. Stack Overview

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS (`frontend/`) — builds to static files in `frontend/dist/` (including `frontend/public/.htaccess`).
- **Backend:** Node.js (`>=20`) + Express 5 + TypeScript (`backend/`) — compiles to `backend/dist/server.js`.
- **Database & ORM:** **PostgreSQL** + Prisma (`backend/prisma/schema.prisma`, `backend/prisma/migrations/`).

---

## 2. Build, Start & Database Commands

```bash
# Install workspace dependencies
npm install

# Generate Prisma Client
npm run db:generate

# Production build (backend TypeScript + frontend Vite bundle)
npm run build

# Apply Prisma migrations and seed (production)
npm --workspace=backend run db:deploy
npm --workspace=backend run db:seed

# Provision initial Super Admin (via env vars; never hardcode)
SUPER_ADMIN_NAME="Heritage Vastra Owner" \
SUPER_ADMIN_EMAIL="owner@yourdomain.com" \
SUPER_ADMIN_PASSWORD="<12+ char strong password>" \
npm --workspace=backend run admin:provision

# Start backend API server
npm --workspace=backend run start
```

### Verification Commands

```bash
npm run format:check
npm run typecheck
npm run lint
npm run build
npm test
```

---

## 3. Environment Variables

See [`.env.example`](./.env.example) for the full list of variables. **Never commit `.env` or real credentials.**

### Required Backend (`backend/.env` or hosting panel env vars)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (`postgresql://USER:PASS@HOST:5432/DB_NAME?sslmode=require`) |
| `AUTH_COOKIE_SECRET` | Session signing secret (minimum 16 chars; 32+ recommended) |
| `PAYMENT_WEBHOOK_SECRET` | Webhook signature secret |
| `NODE_ENV` | `production` |
| `PORT` | Backend listening port (default `4000`) |
| `CORS_ORIGIN` | Allowed storefront origin (`https://heritage-vastra.insmittech.com`) |
| `PUBLIC_APP_URL` | Public storefront URL (`https://heritage-vastra.insmittech.com`) |
| `COOKIE_SECURE` | `true` when served over HTTPS |

### Optional Backend Variables

- Storefront defaults: `GUEST_CHECKOUT_ENABLED`, `DEFAULT_CURRENCY` (`INR` or `GBP`)
- Media uploads (Cloudinary; falls back to `backend/uploads/`): `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Payments: `PAYMENT_PROVIDER` (`test_gateway` | `stripe` | `razorpay`), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- Email (SMTP): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

### Frontend Build Variables (`frontend/.env`)

- `VITE_API_BASE_URL`: Full API URL if hosted on a separate domain/subdomain (defaults to `/api/v1` when proxied on the same domain)
- `VITE_APP_ENV`: `production`

---

## 4. GitHub Repository & SSH Deploy Key

- **Remote:** `https://github.com/insmittech/Heritage-Vastra.git`
- **Local deploy key generated:** `~/.ssh/heritage_vastra_deploy_ed25519` (private key stays local/on server; **never** commit or upload private keys).
- **Add public key to GitHub:**
  1. Open `https://github.com/insmittech/Heritage-Vastra` → **Settings** → **Deploy keys** → **Add deploy key**.
  2. Set Title (e.g. `Serverbyt Deploy Key`), paste the contents of `~/.ssh/heritage_vastra_deploy_ed25519.pub`, and click **Add key**.

---

## 5. Serverbyt / Hosting Panel Deployment (SSH Disabled Fallback)

TCP checks to `heritage-vastra.insmittech.com` on ports `22` and `2222` returned `ECONNREFUSED`, so direct SSH deployment is unavailable on the current plan.

A clean archive **`deploy.zip`** (excluding `node_modules`, `.env`, `.git`, and logs) is generated in the project root for panel upload.

### A. Static Frontend (`public_html/`)
1. Open Serverbyt Control Panel → **File Manager** → navigate to `public_html` (or the document root for `heritage-vastra.insmittech.com`).
2. Upload `deploy.zip` and extract it (or upload the contents of `frontend/dist/` directly into `public_html/`).
3. Move/copy everything inside `frontend/dist/` (`index.html`, `assets/`, `images/`, `robots.txt`, `sitemap.xml`, and `.htaccess`) into `public_html/`.
   - Ensure **Show Hidden Files** is enabled in File Manager so `.htaccess` is visible and placed in `public_html/`.

### B. Backend API (`Node.js` App + PostgreSQL)
> **Note:** This backend requires **Node.js (>=20)** and **PostgreSQL**. Standard shared hosting plans only provide Apache + PHP + MySQL/MariaDB. If your Serverbyt plan includes **Setup Node.js App** and PostgreSQL (or if you host the backend on a Node/PostgreSQL host such as Render, Railway, Fly.io, or a VPS):

1. **Git Deploy (if available in panel):**
   - Open **Git Version Control** → **Create** → clone `https://github.com/insmittech/Heritage-Vastra.git` (or SSH URL using the deploy key).
2. **Setup Node.js App (cPanel / Serverbyt Node Selector):**
   - Open **Setup Node.js App** → **Create Application**.
   - **Node.js version:** `20.x` (or `22.x`).
   - **Application mode:** `Production`.
   - **Application root:** path containing the extracted project (or `backend`).
   - **Application startup file:** `backend/dist/server.js`.
   - **Environment Variables** section in the Node.js App UI: add `NODE_ENV=production`, `PORT`, `DATABASE_URL`, `AUTH_COOKIE_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `CORS_ORIGIN=https://heritage-vastra.insmittech.com`, `PUBLIC_APP_URL=https://heritage-vastra.insmittech.com`, and `COOKIE_SECURE=true`.
   - Click **Run NPM Install**, then run:
     - `npm --workspace=backend run db:generate`
     - `npm --workspace=backend run db:deploy`
     - `npm --workspace=backend run db:seed`
3. **Connect Frontend to Backend:**
   - If the backend is proxied at `/api` on the same domain, uncomment the two `mod_proxy` `RewriteRule` lines in `public_html/.htaccess`.
   - If the backend runs on a separate API domain/subdomain (e.g. `https://api.heritage-vastra.insmittech.com`), set `VITE_API_BASE_URL=https://api.heritage-vastra.insmittech.com/api/v1` in `frontend/.env`, run `npm --workspace=frontend run build`, and upload `frontend/dist/` to `public_html/`.
