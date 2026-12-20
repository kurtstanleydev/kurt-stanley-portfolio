import { EXTENDED_ARCH_SPECS } from './architectureSpecsExtended';
import { FEATURED_EXTRA_ARCH_SPECS } from './architectureSpecsFeatured';

export interface ArchNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
  tier: 'client' | 'core' | 'infra';
  emphasis?: boolean;
  protocol: string;
  detail: string;
  metric?: string;
}

export interface ArchEdge {
  id: string;
  from: string;
  to: string;
  d: string;
  dashed?: boolean;
  label?: string;
}

export interface ArchTraceStep {
  nodeId: string;
  edgeId?: string;
  reverse?: boolean;
  verb: string;
  payload: string;
}

export interface ArchSpec {
  caption: string;
  traceLabel: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  trace: ArchTraceStep[];
}

const BASE_ARCH_SPECS: Record<string, ArchSpec> = {
  'likhang-kamay': {
    caption: 'Client + Three.js 3D -> Laravel 12 RBAC -> PostgreSQL & Webhooks',
    traceLabel: 'Order & Courier Flow',
    nodes: [
      {
        id: 'ui',
        x: 24,
        y: 42,
        w: 164,
        h: 72,
        title: 'React + Inertia UI',
        sub: 'Buyer · Artisan · Admin',
        tier: 'client',
        protocol: 'Inertia + React',
        detail: 'Role-scoped storefronts, Walk-In POS, and B2B Supply Hub routed through Inertia props.',
        metric: '4-Role RBAC',
      },
      {
        id: 'three',
        x: 24,
        y: 146,
        w: 164,
        h: 72,
        title: 'Three.js / R3F 3D',
        sub: '.glb / .gltf Glaze Viewer',
        tier: 'client',
        protocol: 'WebGL · R3F',
        detail: 'Interactive 360-degree ceramic mesh and glaze inspector paired with per-SKU studio asset tools.',
        metric: '360° SKU Viewer',
      },
      {
        id: 'core',
        x: 238,
        y: 88,
        w: 170,
        h: 88,
        title: 'Laravel 12 Core',
        sub: '4-Role RBAC · ERP · Guards',
        tier: 'core',
        emphasis: true,
        protocol: 'Laravel 12 · PHP',
        detail: 'Slim controllers delegating ERP, payroll, and checkout orchestration with single-device session guards.',
        metric: '82 Controllers · 61 Services',
      },
      {
        id: 'pg',
        x: 454,
        y: 24,
        w: 162,
        h: 58,
        title: 'Neon PostgreSQL',
        sub: 'Ledger & ACID Inventory',
        tier: 'infra',
        protocol: 'PostgreSQL · ACID',
        detail: 'Transactional order ledgers, stock locks, and studio payroll runs persisted across additive migrations.',
        metric: '222 Migrations · 490 Tests',
      },
      {
        id: 'supabase',
        x: 454,
        y: 102,
        w: 162,
        h: 58,
        title: 'Supabase Realtime',
        sub: 'Buyer-Artisan Chat',
        tier: 'infra',
        protocol: 'WebSockets · RLS',
        detail: 'Live buyer-artisan commission threads synchronized directly alongside order fulfillment states.',
        metric: 'Realtime Threads',
      },
      {
        id: 'paymongo',
        x: 454,
        y: 180,
        w: 162,
        h: 58,
        title: 'PayMongo HMAC',
        sub: 'Verified Webhooks',
        tier: 'infra',
        protocol: 'HMAC-SHA256',
        detail: 'Cryptographically verified GCash and card payment webhooks idempotently settling order state.',
        metric: 'Signed Settlement',
      },
      {
        id: 'lalamove',
        x: 454,
        y: 258,
        w: 162,
        h: 58,
        title: 'Lalamove API',
        sub: 'Courier Booking & Tracking',
        tier: 'infra',
        protocol: 'REST Webhook',
        detail: 'Automated courier quotation, booking, and fulfillment tracking bound to verified paid orders.',
        metric: 'Courier Dispatch',
      },
    ],
    edges: [
      { id: 'e-ui-core', from: 'ui', to: 'core', d: 'M188 78 L214 78 L214 120 L238 120', label: 'POST /checkout' },
      { id: 'e-three-core', from: 'three', to: 'core', d: 'M188 182 L214 182 L214 148 L238 148', label: 'SKU Mesh Bind' },
      { id: 'e-core-pg', from: 'core', to: 'pg', d: 'M408 110 L432 110 L432 53 L454 53', label: 'ACID Lock' },
      { id: 'e-core-supabase', from: 'core', to: 'supabase', d: 'M408 126 L454 126', dashed: true, label: 'Thread Push' },
      { id: 'e-core-paymongo', from: 'core', to: 'paymongo', d: 'M408 142 L432 142 L432 209 L454 209', label: 'HMAC Verify' },
      { id: 'e-core-lalamove', from: 'core', to: 'lalamove', d: 'M408 158 L424 158 L424 287 L454 287', dashed: true, label: 'Courier Book' },
    ],
    trace: [
      {
        nodeId: 'ui',
        verb: 'POST /checkout',
        payload: 'Buyer submits ceramic cart payload with selected glaze SKU and delivery coordinates.',
      },
      {
        nodeId: 'core',
        edgeId: 'e-ui-core',
        verb: 'RBAC + Guard',
        payload: 'Laravel 12 validates single-device session guard, stock availability, and server-computed pricing.',
      },
      {
        nodeId: 'pg',
        edgeId: 'e-core-pg',
        verb: 'ACID Commit',
        payload: 'PostgreSQL decrements SKU stock atomically inside a transaction and opens an unpaid ledger row.',
      },
      {
        nodeId: 'paymongo',
        edgeId: 'e-core-paymongo',
        verb: 'HMAC-SHA256',
        payload: 'PayMongo webhook signature passes verification, marking the order ledger paid.',
      },
      {
        nodeId: 'lalamove',
        edgeId: 'e-core-lalamove',
        verb: 'Dispatch Booked',
        payload: 'Lalamove booking dispatches pickup with live courier tracking surfaced to buyer and artisan.',
      },
    ],
  },
  'pastil-ni-liling': {
    caption: 'Next.js 16 Portals -> Laravel Sanctum API -> hub_id Tenant Store',
    traceLabel: 'Branch POS & Hub Sync',
    nodes: [
      {
        id: 'pos',
        x: 24,
        y: 36,
        w: 164,
        h: 66,
        title: 'Cashier POS UI',
        sub: '44px Touch Ergonomics',
        tier: 'client',
        protocol: 'Next.js 16 · React 19',
        detail: 'Dual Retail & Wholesale B2B branch POS terminal with live stock counts and offline order sync.',
        metric: '44px Touch Targets',
      },
      {
        id: 'portal',
        x: 24,
        y: 128,
        w: 164,
        h: 66,
        title: 'Franchise Portal',
        sub: 'Branch Orders & Stock',
        tier: 'client',
        protocol: 'App Router · TS',
        detail: 'Hub managers request commissary restocks and inspect branch-scoped FIFO batch inventory.',
        metric: 'Branch Scoped',
      },
      {
        id: 'admin',
        x: 24,
        y: 220,
        w: 164,
        h: 66,
        title: 'Central Admin',
        sub: 'Payroll & Margins',
        tier: 'client',
        protocol: 'Executive UI',
        detail: 'Computes NCR statutory baseline payroll plus 5% POS commissions against consumed COGS and waste.',
        metric: '5% Commission Math',
      },
      {
        id: 'api',
        x: 238,
        y: 108,
        w: 170,
        h: 96,
        title: 'Laravel REST API',
        sub: 'Sanctum + Spatie RBAC',
        tier: 'core',
        emphasis: true,
        protocol: 'Sanctum · 66 Endpoints',
        detail: 'Headless Laravel API enforcing 5-role Spatie RBAC across 20 controllers and 34 Form Requests.',
        metric: '128 Tests · 976 Assertions',
      },
      {
        id: 'pg',
        x: 454,
        y: 66,
        w: 162,
        h: 74,
        title: 'PostgreSQL Tenant',
        sub: 'Strict hub_id Isolation',
        tier: 'infra',
        protocol: 'PostgreSQL · FIFO',
        detail: 'Enforces strict hub_id scoping with FIFO batch deduction and ACID payroll/order transactions.',
        metric: '32 Migrations',
      },
      {
        id: 'cache',
        x: 454,
        y: 172,
        w: 162,
        h: 74,
        title: 'Analytics Cache',
        sub: 'InvalidatesCache Trait',
        tier: 'infra',
        protocol: 'Model Observer',
        detail: 'InvalidatesAnalyticsCache model trait clears hub margin and waste rollups immediately after writes.',
        metric: 'Zero Stale Rollups',
      },
    ],
    edges: [
      { id: 'e-pos-api', from: 'pos', to: 'api', d: 'M188 69 L214 69 L214 134 L238 134', label: 'POST /pos/orders' },
      { id: 'e-portal-api', from: 'portal', to: 'api', d: 'M188 161 L238 161', label: 'Restock Query' },
      { id: 'e-admin-api', from: 'admin', to: 'api', d: 'M188 253 L214 253 L214 184 L238 184', label: 'Margin Rollup' },
      { id: 'e-api-pg', from: 'api', to: 'pg', d: 'M408 138 L432 138 L432 103 L454 103', label: 'hub_id + FIFO' },
      { id: 'e-api-cache', from: 'api', to: 'cache', d: 'M408 174 L432 174 L432 209 L454 209', dashed: true, label: 'Invalidate Tags' },
    ],
    trace: [
      {
        nodeId: 'pos',
        verb: 'POS Checkout',
        payload: 'Cashier finalizes multi-channel branch ticket with buffered offline resilience.',
      },
      {
        nodeId: 'api',
        edgeId: 'e-pos-api',
        verb: 'Sanctum + Spatie',
        payload: 'REST Form Request validates cashier token, branch permission, and payload schema.',
      },
      {
        nodeId: 'pg',
        edgeId: 'e-api-pg',
        verb: 'hub_id + FIFO',
        payload: 'PostgreSQL records order under strict hub_id scope and deducts oldest FIFO batch quantities.',
      },
      {
        nodeId: 'cache',
        edgeId: 'e-api-cache',
        verb: 'Cache Evicted',
        payload: 'InvalidatesAnalyticsCache purges revenue/COGS cache so Central Admin reflects live margins.',
      },
    ],
  },
};

const FALLBACK_SPEC: ArchSpec = {
  caption: 'Client Interface -> Typed API & Auth Layer -> Relational Database',
  traceLabel: 'Request Lifecycle',
  nodes: [
    {
      id: 'client',
      x: 28,
      y: 118,
      w: 164,
      h: 84,
      title: 'Web Client',
      sub: 'TypeScript + React',
      tier: 'client',
      protocol: 'HTTPS + JSON',
      detail: 'Strict TypeScript UI validating user inputs before dispatch.',
    },
    {
      id: 'api',
      x: 238,
      y: 118,
      w: 164,
      h: 84,
      title: 'API & Auth',
      sub: 'Validation & RBAC',
      tier: 'core',
      emphasis: true,
      protocol: 'Schema + RBAC',
      detail: 'Authenticates caller identity, validates schemas, and isolates side effects.',
    },
    {
      id: 'db',
      x: 448,
      y: 118,
      w: 164,
      h: 84,
      title: 'Database',
      sub: 'ACID Relational Store',
      tier: 'infra',
      protocol: 'PostgreSQL ACID',
      detail: 'Persists normalized state atomically with foreign-key constraints.',
    },
  ],
  edges: [
    { id: 'e-client-api', from: 'client', to: 'api', d: 'M192 160 L238 160', label: 'Typed Request' },
    { id: 'e-api-db', from: 'api', to: 'db', d: 'M402 160 L448 160', label: 'ACID Query' },
  ],
  trace: [
    { nodeId: 'client', verb: 'Client Submit', payload: 'Client dispatches typed payload.' },
    { nodeId: 'api', edgeId: 'e-client-api', verb: 'Auth + Validate', payload: 'API verifies permissions and schema.' },
    { nodeId: 'db', edgeId: 'e-api-db', verb: 'ACID Commit', payload: 'Relational store commits state safely.' },
  ],
};

export function getArchitectureSpec(projectId: string): ArchSpec {
  return (
    BASE_ARCH_SPECS[projectId] ??
    FEATURED_EXTRA_ARCH_SPECS[projectId] ??
    EXTENDED_ARCH_SPECS[projectId] ??
    FALLBACK_SPEC
  );
}
