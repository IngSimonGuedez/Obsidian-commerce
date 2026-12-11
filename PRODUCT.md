# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TypeScript (strict), Next.js (App Router), Tailwind CSS v4, shadcn/ui + Radix Primitives, Motion (`motion/react`), TanStack Table, Recharts, React Hook Form + Zod, PostgreSQL.

## Users

1. **Store Owners & Merchant Teams (Primary Operational Users):** Entrepreneurs and growing SMBs—initially across Latin America and expanding globally—managing products, inventory, orders, customers, storefront design, and subscriptions without needing technical skills.
2. **Storefront Buyers:** Mobile-first and desktop shoppers purchasing physical or digital goods from an individual merchant's isolated online store.
3. **Platform Superadministrators:** Internal SaaS operators governing plans, recurring billing, tenants, support tickets, and platform health.

## Product Purpose

An international, commercial-grade **multi-tenant Ecommerce SaaS platform (Shopify-model)** where anyone can launch, customize, operate, and scale an independent online business under a monthly or annual subscription (`Free`, `Starter`, `Professional`, `Enterprise`).

## Positioning

Combines **zero-code storefront creation** and **enterprise-grade multi-tenant isolation** with native readiness for **Latin American commerce realities** (local currencies ISO 4217, configurable regional taxes IVA/IGV/ITBMS, asynchronous/local + global payment adapters) and seamless international scaling.

## Operating Context

Five connected environments with strict permission and tenant boundaries:
1. **Commercial SaaS Website** (`Persuade` mode — 17 routes)
2. **Auth, Access & Guided Store Onboarding** (`Operate/Onboard` mode — 10 routes)
3. **Merchant Admin Panel** (`Operate` mode — 66 routes grouped into 10 sidebar sections)
4. **Buyer Storefront** (`Persuade/Operate` mode — 22 template-driven routes per store)
5. **SaaS Superadmin Control Center** (`Operate` mode — 23 global governance routes)

## Capabilities and Constraints

- Strict **Spec-Driven Development (SDD)** workflow: no production code in `src/` without an approved `spec.md`, `plan.md`, and atomic task in `tasks.md`.
- Strict **multi-tenant isolation** (`store_id` mandatory on all merchant/storefront domain queries).
- Exact integer/fixed-precision money handling (`Money` + ISO 4217) and `UTC` timestamps.
- 100% free, open-source frontend libraries only (MIT/Apache 2.0; zero paid UI kits or proprietary runtime dependencies).

## Brand Commitments

- Merchant Admin, Superadmin & Commercial SaaS surfaces follow **OBSIDIAN — Dark Cinematic Art Direction** defined in [`DESIGN.md`](DESIGN.md), [`docs/design-system.md`](docs/design-system.md), and [`.agents/skills/obsidian-art-direction/SKILL.md`](.agents/skills/obsidian-art-direction/SKILL.md).
- Documentation in Spanish; source code, types, and technical identifiers in English.

## Product Principles

1. **Clarity at Operational Speed:** Merchants check orders, stock, and revenue dozens of times a day; scanability, `tabular-nums`, and crisp status hierarchy beat decorative clutter.
2. **Guided Simplicity:** A non-technical founder must go from signup to a live, trustworthy store in minutes.
3. **Reusable Universal Primitives:** Build ~48 cohesive, themeable views and compound components rather than 138 disconnected screens.
4. **LATAM-First, Global-Ready:** Every form, price, tax, and date component handles regional diversity cleanly from day one.

## Accessibility & Inclusion

WCAG 2.1 AA minimum contrast, full keyboard navigation (`Ctrl + K`, focus rings, Radix WAI-ARIA), `prefers-reduced-motion` support, and mobile-first ergonomics (`≥ 16px` mobile inputs, `44px` touch targets).
