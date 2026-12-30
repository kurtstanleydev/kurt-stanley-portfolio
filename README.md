<div align="center">

<img src="public/og-image.png" alt="Kurt Stanley — Full-Stack Web Developer Portfolio" width="840" />

<br />

# Kurt Stanley — Portfolio

**Full-Stack Web Developer · Multi-Tenant ERPs · Production Web Apps · AI Developer Tools**

[Live Site](https://kurt-stanley-portfolio.vercel.app) &nbsp;&middot;&nbsp; [Resume PDF](public/Kurt-Stanley-Resume.pdf) &nbsp;&middot;&nbsp; [Customization Guide](CUSTOMIZE.md)

</div>

---

Most developer portfolios are static landing pages with a handful of outbound links. This repository is a production **React 19 + TypeScript + Vite 6** web application engineered with a custom WebGL opening sequence, an AI streaming assistant, interactive zero-backend sandboxes of my shipped platforms, dynamic per-project social cards, and a local-only visual CMS.

## What Makes It Different

- **3D WebGL Cinema Intro & Procedural Audio** — Full-screen hardware-accelerated opening sequence built with a zero-GC render loop, titanium lighting calibration, mobile VRAM optimization, and procedural Web Audio sound design.
- **Embedded Multi-Role Product Sandboxes (`public/demos/`)** — Visitors can click straight into interactive, self-contained role-switched demos of shipped platforms without creating accounts or waking a database.
- **AI Portfolio Assistant (`api/chat.ts`)** — Streaming conversational guide with local fallback matchers, abort/stop controls, and unit-tested prompt routing.
- **120fps Spring Wordmark & Tactile Micro-Interactions** — Interactive footer typography with foil spotlight illumination, physics-driven reassembly easter eggs, command palette navigation, and morphing social preview cards.
- **Hardened Edge Delivery (`vercel.json`)** — Strict Content-Security-Policy with hashed inline bootstrap script, HSTS preload, `sin1` edge routing, immutable font/asset caching, and bot-aware Open Graph rewrites (`/?project=<slug>` -> `/api/og`).
- **Local-Only Visual CMS (`/kurtaccess`)** — A Vite dev-server middleware plugin that lets me edit every section visually and write straight back to `src/data/portfolio.json`, guarded by constant-time SHA-256 verification and progressive lockout backoff—completely excluded from production bundles.

## Embedded Interactive Sandboxes

| Demo Suite | Simulated Roles | Location |
| :--- | :--- | :--- |
| **Likhang Kamay** (Clayworks ERP & 3D Marketplace) | `guest`, `buyer`, `artisan`, `staff`, `supplier`, `super-admin` | [`public/demos/likhang-kamay/`](public/demos/likhang-kamay/) |
| **Pastil ni Liling** (Franchise ERP & POS) | `guest`, `customer`, `franchisee`, `admin` | [`public/demos/pastil-ni-liling/`](public/demos/pastil-ni-liling/) |
| **Linggit Event Suite** (Storybook Invitation) | `guest` multi-scene spread | [`public/demos/linggit-event-suite/`](public/demos/linggit-event-suite/) |

## Serverless API Surface

| Endpoint | Purpose |
| :--- | :--- |
| `POST /api/chat` | Streams answers about projects, skills, and availability |
| `POST /api/contact` | Validates and stores public contact inquiries in Supabase (+ optional Resend alert) |
| `GET /api/github` | Serves cached GitHub activity metrics for the portfolio showcase |
| `GET/POST /api/inquiries` | Inquiry management portal for reviewing and triaging incoming leads |
| `GET /api/og` | Generates dynamic Open Graph previews when sharing deep project links |

## Architecture & Stack

| Layer | Technologies |
| :--- | :--- |
| **UI & Styling** | React 19, TypeScript 5.8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **Build & Tooling** | Vite 6, custom `kurtaccess-dev-save` Vite middleware, `scripts/verify-portfolio.mjs` |
| **Backend / Edge** | Vercel Functions (`sin1`), Supabase (inquiries storage), Resend (optional email alerts) |
| **Observability** | `@vercel/analytics`, `@vercel/speed-insights` |
| **Testing** | Node native test runner (`node --test tests/*.test.mjs`) + GitHub Actions CI |

## Local Development

```bash
git clone https://github.com/kurtstanleydev/kurt-stanley-portfolio.git
cd kurt-stanley-portfolio
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173` for the live site, or `http://localhost:5173/kurtaccess` during local development to unlock the visual content editor (see [`CUSTOMIZE.md`](CUSTOMIZE.md) for key hash generation and screenshot/resume updates).

### Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_ADMIN_KEY_HASH` | Local CMS | SHA-256 hex digest for unlocking `/kurtaccess` in dev |
| `SUPABASE_URL` | Contact form | Supabase project URL for `/api/contact` |
| `SUPABASE_PUBLISHABLE_KEY` | Contact form | Public Supabase key for contact submissions |
| `SUPABASE_SECRET_KEY` | Dev inbox | Server key for triaging inquiries locally |
| `RESEND_API_KEY` | Optional | Instant email notifications on new inquiries |

### Commands

```bash
npm run dev         # Start Vite dev server + local /kurtaccess middleware
npm run dev:check   # Verify port 5173 availability before launching
npm run typecheck   # Strict TypeScript project build check
npm test            # Run automated unit tests
npm run build       # Compile TypeScript and build production bundle
```

---

<div align="center">
  <sub>Built and maintained by <a href="https://github.com/kurtstanleydev">Kurt Stanley</a>.</sub>
</div>
