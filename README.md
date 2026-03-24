# CaféOS

An AI-assisted Point of Sale web application built for small to mid-sized cafés in the Philippines. CaféOS digitizes the full order-to-kitchen-to-billing workflow and gives owners AI-powered daily insights into their sales performance — all without touching code.

---

## Why CaféOS

Most small Filipino cafés still run on pen-and-paper order slips and manual end-of-day tallying. This creates missed orders, no sales visibility, and high friction for both staff and owners. CaféOS replaces that with a fast, role-based web POS that works on any tablet or desktop — and gets smarter over time with AI.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.2.1 · React 19 · TypeScript · Tailwind CSS v4 |
| Backend / CMS | Strapi 5.40.0 · Users & Permissions plugin |
| Database | SQLite (dev) · PostgreSQL (production) |
| AI | Groq API via `groq-sdk` (llama-3.3-70b-versatile) |
| Auth | Strapi JWT · `httpOnly` cookies · `jose` |

---

## Project Structure

```
cafe-os/
├── client/          # Next.js frontend (POS, Kitchen, Dashboard, etc.)
└── server/          # Strapi backend (content types, roles, REST API)
```

---

## Features

### Role-Based Access
Four roles managed through Strapi's Users & Permissions plugin — each sees only what they need.

| Role | Access |
|---|---|
| **Owner** | Everything — dashboard, settings, reports, user management |
| **Manager** | Menu editor, sales dashboard, discount management |
| **Cashier** | POS screen, table management, receipt generation |
| **Kitchen** | Kitchen display only — view orders, mark items done |

---

### POS Screen (`/pos`)
The primary cashier interface. Select a table → browse menu by category → add items with optional add-ons → add order notes → send to kitchen in one tap. Designed for speed — order creation in under 30 seconds.

### Kitchen Display (`/kitchen`)
Live order queue for kitchen staff. Auto-polls every 4 seconds. Staff tap items to advance their status (`pending → preparing → done`). When all items on an order are done, the card highlights green as ready for pickup.

### Table Management (`/tables`)
Visual floor map with color-coded table status — green (available), amber (occupied), red (billed). Cashiers tap a table to start an order. A virtual "Takeout" table handles walk-in orders without table assignment.

### Billing & Receipts (`/orders/[id]/receipt`)
Cashier selects a payment method (Cash / GCash / Card), applies an optional discount (senior, PWD, promo, etc.), and generates a receipt. VAT is computed at 12% inclusive as per Philippine standard. Receipt page is print-optimized for 80mm thermal printers.

### Menu Editor (`/menu`)
Full CRUD UI for categories, menu items, and add-ons — no Strapi admin access needed day-to-day. Managers can toggle item availability instantly to 86 an item without deleting it.

### Sales Dashboard (`/dashboard`)
Revenue metrics for today / this week / this month — total revenue, order count, average order value, top 5 best-selling items, and payment method breakdown. Slow-mover alerts surface items ordered fewer than 3 times this week.

### AI Daily Summary
Powered by Groq (Llama 3.3 70B). The dashboard includes a **Generate Summary** button that streams an AI-written daily briefing covering revenue vs. yesterday, top performer, slow-mover alerts, and one actionable recommendation. A weekly digest also runs automatically every Monday at 8am via a Strapi cron job.

### Settings (`/settings`)
Owner-only page to manage store info (name, address, TIN, receipt footer) and the full discount catalogue.

---

## Data Model

```
Category ──< MenuItem >──< AddOn
Table ──< Order ──< OrderItem >──< AddOn
Order ──── Receipt
Discount (standalone)
StoreSetting (single type)
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm 6+

### 1. Start the backend

```bash
cd server
npm install
npm run develop
```

Strapi admin will be available at `http://localhost:1337/admin`.

On first run, create your admin account, then:
1. **Settings → Users & Permissions → Roles** — create `Owner`, `Manager`, `Cashier`, `Kitchen`
2. Grant each role the appropriate content-type permissions
3. **Content Manager → User** — create staff accounts and assign roles

### 2. Configure the frontend

```bash
cd client
npm install
```

Create `client/.env.local`:

```env
NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
STRAPI_JWT_SECRET=<your Strapi JWT_SECRET from server/.env>
GROQ_API_KEY=<your Groq API key>
```

### 3. Start the frontend

```bash
cd client
npm run dev
```

App is available at `http://localhost:3000`.

---

## Environment Variables

### `client/.env.local`

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_STRAPI_URL` | Strapi base URL |
| `STRAPI_JWT_SECRET` | Must match `JWT_SECRET` in `server/.env` |
| `GROQ_API_KEY` | Groq API key for AI insights |

### `server/.env`

| Variable | Description |
|---|---|
| `JWT_SECRET` | Strapi JWT signing secret |
| `APP_KEYS` | Strapi application keys |
| `DATABASE_CLIENT` | `sqlite` (dev) or `postgres` (prod) |
| `GROQ_API_KEY` | Used by the weekly digest cron job |

---

## Switching to PostgreSQL

Update `server/.env`:

```env
DATABASE_CLIENT=postgres
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=cafeos
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=yourpassword
```

Then install the driver and restart:

```bash
cd server
npm install pg
npm run develop
```

> Export your SQLite data first with `npx strapi export` before switching.

---

## PWA / Offline Support

CaféOS is installable as a Progressive Web App on tablets and phones. The service worker (`/public/sw.js`) caches the app shell and menu data. When the device goes offline, the POS remains usable for menu browsing — a red banner is shown and order submission is disabled until connection is restored.

---

## Build Phases

| Phase | Status | Description |
|---|---|---|
| 1 — Core POS | ✅ Complete | Orders, kitchen display, tables, receipts |
| 2 — Management | ✅ Complete | Menu editor, dashboard, discounts, settings |
| 3 — AI Layer | ✅ Complete | Daily summary, slow-mover alerts, weekly digest |
| 4 — Polish | ✅ Complete | Responsive UI, PWA manifest, offline mode |

### Planned (v2)
- Multi-branch support
- Online ordering / delivery integration
- Loyalty points system
- Hardware receipt printer integration
- Raw materials inventory tracking

---

## License

Private — all rights reserved.
