# FOCMA — Handmade Egyptian Paracord

A bilingual (English / Arabic) e-commerce site for handmade paracord bracelets and accessories, with an admin dashboard and a small, security-focused REST API.

**Live demo:** https://focma-project.vercel.app/

> The demo runs the storefront only: products come from `products.json`, orders are sent over WhatsApp, and the admin dashboard is not available.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-built--in-003B57?logo=sqlite&logoColor=white)

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Running without a backend](#running-without-a-backend)
- [API overview](#api-overview)
- [Security](#security)
- [Project structure](#project-structure)
- [Deployment](#deployment)

## Features

### Storefront
- Home, shop, product details, services, about and contact pages
- Cart and favourites, saved in the browser
- Cash-on-delivery checkout with no customer account required
- English and Arabic with full right-to-left layout; the first visit follows the browser language
- Catalogue served by the API, with automatic fallback to a static `products.json`

### Admin dashboard (`/#/admin`)
- Two-step sign-in: password, then a one-time code sent over WhatsApp
- Product management: create, edit, reorder, hide and delete, with Arabic copy
- Order management: search, filter, order and payment status, soft delete and restore
- Editable home page hero section
- Overview, account settings and an audit trail

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router 7 (`HashRouter`), Vite 8 |
| Backend | Node.js, Express 4 |
| Database | SQLite through the built-in `node:sqlite` module |
| Validation | Zod |
| Security middleware | Helmet, CORS, express-rate-limit |

## Getting started

### Prerequisites
- Node.js **22.13 or newer**
- npm

### 1. Clone and install

```bash
git clone https://github.com/MohamedTahaI/FocmaProject.git
cd FocmaProject
npm install
npm install --prefix server
```

### 2. Configure the server

```bash
cp server/.env.example server/.env
```

Generate a session secret and set it as `SESSION_SECRET` in `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Also set `ADMIN_EMAIL`, `ADMIN_PHONE` and `ADMIN_PASSWORD`. The password needs at least 12 characters with upper and lower case letters, a number and a symbol, and must not contain common words such as `admin`, `password` or `focma`.

### 3. Set up the database

```bash
cd server
npm run migrate
npm run seed:admin        # creates the admin account
npm run import:products   # loads public/products.json into the database
```

After seeding, remove `ADMIN_PASSWORD` from `.env`. Only its hash is stored.

> **Warning:** run `import:products` for the initial load only. Running it again overwrites matching products with the contents of `products.json`, including changes made in the dashboard, and clears their Arabic text.

### 4. Run

Use two terminals, both starting at the project root:

```bash
# Terminal 1: API on http://localhost:4000
cd server
npm run dev
```

```bash
# Terminal 2: website on http://localhost:3000
npm run dev
```

The Vite dev server proxies `/api` to the backend.

| Page | URL |
| --- | --- |
| Storefront | `http://localhost:3000` |
| Admin dashboard | `http://localhost:3000/#/admin` |

In development, one-time login codes are written to `dev-otp.log` next to the database file (by default `server/data/dev-otp.log`) instead of being sent.

## Configuration

### Server (`server/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Set to `production` when live |
| `PORT` | `4000` | API port |
| `DATABASE_URL` | `./data/focma.db` | SQLite file path, relative to `server/` |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed origins, comma separated |
| `SESSION_SECRET` | — | Required, at least 32 characters |
| `SESSION_TTL_MINUTES` | `60` | Admin session lifetime |
| `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PHONE`, `ADMIN_PASSWORD` | — | Used by `seed:admin` |
| `OTP_PROVIDER` | `dev` | `dev` or `cloud` (Meta WhatsApp Cloud API) |
| `OTP_TTL_MINUTES` | `5` | Code lifetime |
| `OTP_MAX_ATTEMPTS` | `5` | Attempts allowed per code |
| `WHATSAPP_API_KEY`, `WHATSAPP_PHONE_ID` | — | Required when `OTP_PROVIDER=cloud` |
| `WHATSAPP_TEMPLATE` | `focma_admin_otp` | Approved message template name |
| `TRUST_PROXY` | `false` | Set to `true` behind a reverse proxy |

With `NODE_ENV=production`, the server refuses to start with `OTP_PROVIDER=dev` or with a non-HTTPS frontend origin (localhost excepted).

### Frontend

| Setting | Where | Description |
| --- | --- | --- |
| `VITE_API_URL` | Build-time environment variable | API address in production, e.g. `https://api.example.com/api` |
| `WHATSAPP_NUMBER` | `src/config.js` | Shop WhatsApp number |
| `ORDERS_ENDPOINT` | `src/config.js` | Optional Google Apps Script URL for collecting orders without a backend |

## Running without a backend

The storefront can be deployed as static files only. Build it without `VITE_API_URL` and:

- products are read from `public/products.json` (field descriptions are inside the file);
- orders are posted to the Google Sheet set in `ORDERS_ENDPOINT`, or sent over WhatsApp if none is set.

The admin dashboard requires the backend.

## API overview

All routes are prefixed with `/api`.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `GET` | `/products`, `/products/:id` | Public catalogue |
| `POST` | `/orders` | Place an order |
| `GET` | `/orders/track/:code` | Look up an order by its code |
| `GET` | `/content/hero` | Home page hero content |
| `POST` | `/auth/login`, `/auth/verify-otp` | Two-step sign-in |
| `GET` / `POST` | `/auth/me`, `/auth/logout` | Session |
| various | `/admin/*` | Dashboard endpoints (authenticated) |

The full route list is in [`server/src/routes/index.js`](server/src/routes/index.js).

## Security

- Passwords hashed with scrypt
- Session tokens kept in `HttpOnly` cookies; only their hashes are stored
- CSRF token required on every authenticated state change
- Single-use, expiring one-time codes, stored hashed
- Recent re-authentication required to change the password or permanently erase an order
- Order prices and totals calculated on the server, never taken from the client
- Request validation with Zod, which strips unknown fields
- Parameterised SQL queries
- Rate limiting on public, login, code and admin endpoints
- Strict CORS allow-list and security headers
- Audit log of admin actions, with sensitive values redacted

## Project structure

```text
FocmaProject/
├── public/              # Static files, images and products.json
├── src/
│   ├── admin/           # Dashboard and API client
│   ├── components/      # Shared UI components
│   ├── context/         # Cart, favourites and products state
│   ├── hooks/
│   ├── i18n/            # English and Arabic strings
│   └── pages/           # Storefront pages
├── server/
│   └── src/
│       ├── config/      # Environment loading and checks
│       ├── controllers/
│       ├── db/          # Schema, migrations and seed scripts
│       ├── middleware/  # Auth, validation, rate limiting, errors
│       ├── repositories/
│       ├── routes/
│       ├── services/    # Sessions, OTP, WhatsApp, audit
│       └── utils/
├── index.html
└── vite.config.js
```

## Deployment

**Frontend**

```bash
VITE_API_URL=https://api.example.com/api npm run build
```

Upload the contents of `dist/` to any static host. Asset paths are relative and routing is hash-based, so no rewrite rules are needed.

**Backend**

Deploy `server/` to a Node.js host and set the environment variables there.

- The `npm` scripts load `server/.env`. On hosts that inject variables themselves, start the server with `node src/server.js`.
- Keep the database outside the deployment folder so a redeploy does not erase it.
- The production session cookie uses `SameSite=None; Secure`, so both sites must use HTTPS.

A step-by-step Hostinger guide (in Arabic) is in [`HOSTINGER-DEPLOY-GUIDE.txt`](HOSTINGER-DEPLOY-GUIDE.txt).
