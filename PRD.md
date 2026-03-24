# CaféOS — Product Requirements Document

**Version:** 1.0  
**Date:** March 2026  
**Author:** Deihl  
**Stack:** Next.js · Strapi · PostgreSQL · Prisma · AI (Claude/OpenAI)

---

## 1. Overview

### 1.1 Product Summary

CaféOS is an AI-assisted Point of Sale (POS) web application designed for small to mid-sized cafés and restaurants in the Philippines. It digitizes the order-to-kitchen-to-billing workflow while giving owners AI-powered insights into their daily sales performance — all manageable through a no-code admin panel.

### 1.2 Problem Statement

Most small Filipino cafés rely on pen-and-paper order slips, fragmented group chats with the kitchen, and manual end-of-day tallying. This leads to:

- Miscommunication between cashiers and kitchen staff
- No visibility into sales trends or inventory velocity
- High cost or complexity of existing POS solutions

### 1.3 Solution

A lightweight, role-based web POS where:

- Cashiers punch in orders through a clean, fast UI
- Kitchen staff see a live order queue and mark items as done
- Managers update the menu and monitor sales without touching code
- Owners get an AI-generated daily summary with actionable insights

---

## 2. Goals & Success Metrics

| Goal | Metric |
|------|--------|
| Reduce order miscommunication | Zero missing orders in kitchen queue |
| Speed up cashier workflow | Order created in under 30 seconds |
| Give owners sales visibility | Dashboard loads with accurate daily summary |
| Onboarding ease | New cashier productive within 10 minutes |

---

## 3. User Roles & Permissions

| Role | Access |
|------|--------|
| **Owner** | Full access — all pages, settings, reports, user management |
| **Manager** | Menu management, sales dashboard, discount/promo control |
| **Cashier** | POS screen, order creation, table management, receipt generation |
| **Kitchen** | Kitchen display screen only — view orders, update item status |

All roles are managed via **Strapi's built-in Users & Permissions plugin.**

---

## 4. Core Features

### 4.1 Menu Management (Strapi Admin)

Managers and owners manage the full menu through Strapi's admin panel — no code required.

**Strapi Content Types:**

- **Category** — `name`, `slug`, `sort_order`
- **MenuItem** — `name`, `description`, `price`, `photo` (media), `is_available` (toggle), `category` (relation), `add_ons` (relation)
- **AddOn** — `name`, `price` (e.g. extra shot, oat milk, upsize)

**Behavior:**
- `is_available` toggle lets staff 86 an item instantly without deleting it
- Menu changes reflect on the POS in real time (Next.js revalidation)

---

### 4.2 Table Management

**Strapi Content Type:**

- **Table** — `table_number`, `label` (e.g. "Window Seat 1"), `status` (`available` | `occupied` | `billed`), `capacity`

**Next.js Page:** `/tables`

- Visual floor map showing table statuses
- Cashier taps a table to start an order
- Status updates automatically as orders are created and billed

---

### 4.3 POS / Order Entry Screen

The primary cashier-facing interface.

**Next.js Page:** `/pos`

**Flow:**
1. Cashier selects a table (or marks as takeout)
2. Browses menu by category
3. Taps items to add to the current order
4. Adds add-ons per item if applicable
5. Adds optional order notes
6. Hits "Send to Kitchen" — order is saved to Strapi and appears on kitchen screen

**Strapi Content Types:**

- **Order** — `order_number`, `table` (relation), `status` (`pending` | `preparing` | `ready` | `billed` | `cancelled`), `cashier` (user relation), `notes`, `created_at`
- **OrderItem** — `order` (relation), `menu_item` (relation), `quantity`, `add_ons` (relation), `item_status` (`pending` | `preparing` | `done`)

---

### 4.4 Kitchen Display Screen

A dedicated view for kitchen staff — auto-refreshes every few seconds.

**Next.js Page:** `/kitchen`

**Behavior:**
- Shows all active orders with items and notes
- Kitchen staff tap an item to mark it as `preparing` → `done`
- Order card is highlighted when all items are done (ready for pickup/serving)
- Oldest orders surface to the top

---

### 4.5 Billing & Receipt

**Next.js Page:** `/orders/[id]/receipt`

**Flow:**
1. Cashier marks order as "Bill Out"
2. System calculates subtotal, applicable discounts, VAT (12% PH standard)
3. Receipt page generated — printable and shareable via link
4. Order status updated to `billed`, table status reset to `available`

**Strapi Content Types:**

- **Discount** — `name`, `type` (`percentage` | `fixed`), `value`, `is_active`, `applies_to` (e.g. senior, PWD, promo)
- **Receipt** — `order` (relation), `subtotal`, `discount_applied`, `tax`, `total`, `payment_method` (`cash` | `gcash` | `card`), `issued_at`

---

### 4.6 Sales Dashboard

**Next.js Page:** `/dashboard`

**Metrics displayed:**
- Total revenue today / this week / this month
- Number of orders served
- Top 5 best-selling items
- Busiest hour of the day (order heatmap)
- Revenue by payment method breakdown

All data pulled from Strapi's Orders and Receipts collections via filtered API calls.

---

### 4.7 AI Insights (AI Layer)

Triggered at end of day or on demand from the dashboard.

**Capabilities:**

| Feature | Description |
|---------|-------------|
| **Daily Summary** | "You served 87 orders today. Revenue was ₱18,450 — up 22% from yesterday." |
| **Top Performer** | "Caramel Macchiato was your #1 item. Consider featuring it more prominently." |
| **Slow Mover Alert** | "Tuna Panini has been ordered fewer than 3 times this week. Consider repricing or removing." |
| **Restock Nudge** | Based on sales velocity, flags items likely to run out before closing |
| **Weekly Digest** | Monday morning summary of last week's performance with 3 actionable suggestions |

**Implementation:**
- Next.js API route `/api/ai/insights` fetches last N orders from Strapi
- Structures the data and sends it as context to the AI API
- Response streamed back to the dashboard UI

---

## 5. Technical Architecture

```
┌─────────────────────────────────────────────┐
│                  Next.js                     │
│  /pos  /kitchen  /tables  /dashboard  /menu  │
│           /orders/[id]/receipt               │
└────────────────────┬────────────────────────┘
                     │ REST API
┌────────────────────▼────────────────────────┐
│                   Strapi                     │
│  Content Types · Users & Permissions         │
│  Media Library · Webhooks                    │
└────────────────────┬────────────────────────┘
                     │
┌────────────────────▼────────────────────────┐
│              PostgreSQL                      │
│         (via Prisma ORM or Strapi default)   │
└─────────────────────────────────────────────┘
                     +
┌─────────────────────────────────────────────┐
│              AI API (Claude / OpenAI)        │
│  Called from Next.js API routes only         │
│  Context: structured sales data from Strapi  │
└─────────────────────────────────────────────┘
```

---

## 6. Strapi Content Type Summary

| Collection | Key Fields |
|------------|------------|
| `category` | name, slug, sort_order |
| `menu-item` | name, price, photo, is_available, category, add_ons |
| `add-on` | name, price |
| `table` | table_number, label, status, capacity |
| `order` | order_number, table, status, cashier, notes |
| `order-item` | order, menu_item, quantity, add_ons, item_status |
| `discount` | name, type, value, is_active |
| `receipt` | order, subtotal, discount, tax, total, payment_method |

---

## 7. Next.js Pages & Routes

| Route | Role | Description |
|-------|------|-------------|
| `/` | All | Login / role redirect |
| `/pos` | Cashier | Main order entry screen |
| `/kitchen` | Kitchen | Live order queue |
| `/tables` | Cashier | Floor map, table status |
| `/orders/[id]/receipt` | Cashier | Printable receipt |
| `/menu` | Manager | Menu item management UI |
| `/dashboard` | Manager / Owner | Sales metrics + AI insights |
| `/settings` | Owner | User management, discounts, store info |

---

## 8. Build Phases

### Phase 1 — Core POS (MVP)
- [ ] Strapi setup: Menu, Order, OrderItem, Table content types
- [ ] User roles: Cashier, Kitchen, Manager, Owner
- [ ] `/pos` — cashier order entry
- [ ] `/kitchen` — live order queue with status updates
- [ ] `/tables` — table status management
- [ ] Basic receipt page

### Phase 2 — Management Layer
- [ ] `/menu` — manager menu editor UI in Next.js
- [ ] Discounts and promo management
- [ ] Payment method tracking
- [ ] `/dashboard` — sales metrics

### Phase 3 — AI Layer
- [ ] Daily AI sales summary
- [ ] Slow mover and restock alerts
- [ ] Weekly digest email (via Strapi webhook + email provider)

### Phase 4 — Polish
- [ ] Mobile-responsive cashier UI (tablet-friendly)
- [ ] Offline mode for `/pos` (PWA)
- [ ] Multi-branch support (branch relation on all collections)

---

## 9. Out of Scope (v1)

- Online ordering / delivery integration
- Loyalty points system
- Inventory raw materials tracking
- Hardware receipt printer integration (future)
- Mobile app

---

## 10. Open Questions

1. Should takeout orders be tied to a "virtual table" or handled separately?
2. What's the VAT handling — is the displayed price VAT-inclusive or exclusive?
3. Do we need a void/refund flow in v1?
4. Should the kitchen screen auto-refresh via polling or use WebSockets/SSE?

---

*This document is a living PRD and will be updated as the project evolves.*