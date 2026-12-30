<div align="center">

<img src="public/og-image.png" alt="Kurt Stanley — Full-Stack Web Developer Portfolio" width="680" />

<h1>Kurt Stanley &mdash; Portfolio</h1>

<p><em>Not a static résumé page — an interactive exhibition with a 3D WebGL opening, live playable multi-role sandboxes, an AI streaming assistant, and a dev-only visual CMS.</em></p>

<p>
  <a href="https://kurt-stanley-portfolio.vercel.app"><strong>Enter the Live Site</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="public/Kurt-Stanley-Resume.pdf">Resume PDF</a>
  &nbsp;&middot;&nbsp;
  <a href="#the-exhibition-floor">Exhibition Map</a>
  &nbsp;&middot;&nbsp;
  <a href="#local-development">Run Locally</a>
</p>

</div>

---

## The Exhibition Floor

| Wing | What's Inside | Engineering Under the Hood |
| :--- | :--- | :--- |
| **01 · The 3D Opening** | Full-screen WebGL cinema intro with metallic typography and synchronized sound design | Zero-GC render loop, titanium lighting calibration, mobile fill-rate/VRAM tuning, and procedural Web Audio |
| **02 · Playable Sandboxes** | Click straight into working, role-switched demos of my full-stack apps with zero login wall | Self-contained static multi-role mirrors under [`public/demos/`](public/demos/) (`Likhang Kamay`, `Pastil ni Liling`, `Linggit Event Suite`) |
| **03 · Interactive Chrome** | Command palette, morphing social preview cards, 3D-layered service blueprints, and a spring-physics footer wordmark | 120fps spring typography with foil spotlight illumination & reassembly easter eggs, React 19 + Tailwind CSS v4 |
| **04 · Ask the Site** | Streaming AI portfolio chatbot that answers questions about architecture, stack, and availability | `api/chat.ts` streaming route with hardened local matchers, Stop control, and automated Node unit tests |
| **Backstage · `/kurtaccess`** | Full-page visual CMS to edit projects, galleries, services, and experience right in the browser | Vite dev-only middleware (`kurtaccess-dev-save`) writing straight to `src/data/portfolio.json`, guarded by constant-time SHA-256 verification and progressive lockout — completely stripped from production builds |

### Playable Zero-Backend Sandboxes (`public/demos/`)

| Sandbox | Simulated Roles Available |
| :--- | :--- |
| **Likhang Kamay** *(Clayworks ERP & 3D Marketplace)* | `guest`, `buyer`, `artisan`, `staff`, `supplier`, `super-admin` |
| **Pastil ni Liling** *(Franchise ERP & POS)* | `guest`, `customer`, `franchisee`, `admin` |
| **Linggit Event Suite** *(Storybook Invitation)* | Full multi-scene `guest` invitation experience |

## Edge Security & Serverless APIs

Hosted on **Vercel (`sin1`)** with hashed inline CSP bootstrap (`vercel.json`), HSTS preload, immutable font/asset headers, and crawler-aware rewrites that route `/?project=<slug>` links straight to dynamically rendered Open Graph cards:

| Endpoint | Responsibility |
| :--- | :--- |
| `POST /api/chat` | Streams answers about projects, engineering experience, and availability |
| `POST /api/contact` | Validates and stores inquiries in Supabase (+ optional Resend email alert) |
| `GET /api/github` | Serves cached live GitHub profile telemetry |
| `GET/POST /api/inquiries` | Inquiry triage portal for reviewing incoming messages |
| `GET /api/og` | Generates custom per-project social preview cards on demand |

## Local Development

```bash
git clone https://github.com/kurtstanleydev/kurt-stanley-portfolio.git
cd kurt-stanley-portfolio
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173` for the site, or `http://localhost:5173/kurtaccess` during local development to open the visual editor (full instructions in [`CUSTOMIZE.md`](CUSTOMIZE.md)).

```bash
npm run dev:check   # Verify port 5173 before launching
npm run typecheck   # Strict TypeScript build check
npm test            # Run node --test suite
npm run build       # Type-check and compile production bundle
```

<details>
<summary><strong>Environment Variables Reference</strong></summary>

| Variable | Needed For | Description |
| :--- | :--- | :--- |
| `VITE_ADMIN_KEY_HASH` | `/kurtaccess` (dev only) | SHA-256 hex digest of your local editor access key |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | Contact form | Stores public `/api/contact` submissions |
| `SUPABASE_SECRET_KEY` | Local inquiry inbox | Reads and updates inquiries from `/kurtaccess` |
| `RESEND_API_KEY` | Optional | Instant email alerts on new contact submissions |

</details>
