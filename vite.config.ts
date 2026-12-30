import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  MAX_PORTFOLIO_BYTES,
  sanitizeAndValidatePortfolio,
} from './src/data/portfolioSchema.ts';

const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const AUTH_BACKOFF_SECONDS = [0, 0, 5, 15, 30, 60] as const;
const MAX_AUTH_ATTEMPT_ENTRIES = 200;

class PayloadTooLargeError extends Error {}
class InvalidJsonError extends Error {}

interface AuthAttemptState {
  failedAttempts: number;
  lockedUntil: number;
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_PORTFOLIO_BYTES) {
        settled = true;
        req.pause();
        reject(new PayloadTooLargeError('Payload exceeds 1 MB limit'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw));
      } catch {
        reject(new InvalidJsonError('Invalid JSON'));
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  onFinish?: () => void
) {
  if (res.writableEnded) return;
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload), onFinish);
}

function constantTimeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseRequestHost(
  rawHost: string | undefined
): { host: string; hostname: string } | null {
  if (!rawHost) return null;
  const trimmed = rawHost.trim();
  if (!trimmed || /[\s/@\\]/.test(trimmed)) return null;
  try {
    const parsed = new URL(`http://${trimmed}`);
    if (parsed.username || parsed.password) return null;
    return {
      host: parsed.host.toLowerCase(),
      hostname: parsed.hostname.toLowerCase(),
    };
  } catch {
    return null;
  }
}

function isAllowedLocalRequest(req: IncomingMessage): boolean {
  const parsedHost = parseRequestHost(req.headers.host);
  if (!parsedHost || !ALLOWED_LOCAL_HOSTS.has(parsedHost.hostname)) {
    return false;
  }

  const secFetchSiteHeader = req.headers['sec-fetch-site'];
  const secFetchSite =
    typeof secFetchSiteHeader === 'string'
      ? secFetchSiteHeader.trim().toLowerCase()
      : '';
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return false;
  }

  const origin = req.headers.origin;
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (
        (originUrl.protocol !== 'http:' && originUrl.protocol !== 'https:') ||
        originUrl.host.toLowerCase() !== parsedHost.host ||
        !ALLOWED_LOCAL_HOSTS.has(originUrl.hostname.toLowerCase())
      ) {
        return false;
      }
    } catch {
      return false;
    }
  } else if (secFetchSite !== 'same-origin') {
    return false;
  }

  const contentType = (req.headers['content-type'] ?? '').toLowerCase();
  return contentType.includes('application/json');
}

const VALID_INQUIRY_STATUSES = new Set(['new', 'read', 'replied', 'archived']);

interface KurtAccessRequestBody {
  keyHash?: unknown;
  data?: unknown;
  action?: unknown;
  id?: unknown;
  status?: unknown;
}

async function authenticateKurtAccessPost(
  req: IncomingMessage,
  res: ServerResponse,
  expectedHash: string,
  authAttempts: Map<string, AuthAttemptState>
): Promise<KurtAccessRequestBody | null> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return null;
  }

  if (!isAllowedLocalRequest(req)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden origin or content type' });
    return null;
  }

  if (!expectedHash) {
    sendJson(res, 500, {
      ok: false,
      error: 'VITE_ADMIN_KEY_HASH is not configured in .env.local',
    });
    return null;
  }

  const clientKey = req.socket?.remoteAddress ?? 'local';
  const now = Date.now();
  const attemptState = authAttempts.get(clientKey);
  if (attemptState && attemptState.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((attemptState.lockedUntil - now) / 1000);
    res.setHeader('Retry-After', String(retryAfterSeconds));
    sendJson(res, 429, {
      ok: false,
      error: `Too many failed attempts. Retry in ${retryAfterSeconds}s.`,
    });
    return null;
  }

  try {
    const body = (await readJsonBody(req)) as KurtAccessRequestBody;
    const keyHash =
      typeof body?.keyHash === 'string' ? body.keyHash.trim().toLowerCase() : '';
    if (!constantTimeHexEqual(keyHash, expectedHash.toLowerCase())) {
      const failedAttempts = (attemptState?.failedAttempts ?? 0) + 1;
      const cooldownSeconds =
        AUTH_BACKOFF_SECONDS[
          Math.min(failedAttempts - 1, AUTH_BACKOFF_SECONDS.length - 1)
        ];
      const lockedUntil = cooldownSeconds > 0 ? Date.now() + cooldownSeconds * 1000 : 0;
      if (authAttempts.size >= MAX_AUTH_ATTEMPT_ENTRIES && !authAttempts.has(clientKey)) {
        const pruneNow = Date.now();
        for (const [key, state] of authAttempts) {
          if (state.lockedUntil > 0 && state.lockedUntil <= pruneNow) {
            authAttempts.delete(key);
          }
        }
        if (authAttempts.size >= MAX_AUTH_ATTEMPT_ENTRIES) {
          const oldestKey = authAttempts.keys().next().value;
          if (oldestKey !== undefined) authAttempts.delete(oldestKey);
        }
      }
      authAttempts.set(clientKey, { failedAttempts, lockedUntil });
      sendJson(res, 401, {
        ok: false,
        error:
          cooldownSeconds > 0
            ? `Unauthorized access key. Locked for ${cooldownSeconds}s.`
            : 'Unauthorized access key',
      });
      return null;
    }

    authAttempts.delete(clientKey);
    return body;
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      if (!res.writableEnded) {
        res.setHeader('Connection', 'close');
        sendJson(res, 413, { ok: false, error: err.message }, () => {
          req.destroy();
        });
      }
      return null;
    }
    if (err instanceof InvalidJsonError) {
      sendJson(res, 400, { ok: false, error: err.message });
      return null;
    }
    const message = err instanceof Error ? err.message : 'Invalid request payload';
    sendJson(res, 500, { ok: false, error: message });
    return null;
  }
}

function getSupabaseInquiryConfig(env: Record<string, string>) {
  const supabaseUrl = (env.SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const secretKey = (
    env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  return { supabaseUrl, secretKey };
}

function kurtaccessSavePlugin(
  expectedHash: string,
  env: Record<string, string>
): Plugin {
  const authAttempts = new Map<string, AuthAttemptState>();

  return {
    name: 'kurtaccess-dev-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__kurtaccess/save', async (req, res) => {
        const body = await authenticateKurtAccessPost(req, res, expectedHash, authAttempts);
        if (!body) return;

        try {
          const validation = sanitizeAndValidatePortfolio(body?.data);
          if (!validation.ok) {
            sendJson(res, 400, { ok: false, error: validation.error });
            return;
          }

          const targetPath = path.resolve(process.cwd(), 'src/data/portfolio.json');
          const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.${crypto.randomUUID()}.tmp`;
          try {
            fs.writeFileSync(
              tmpPath,
              `${JSON.stringify(validation.data, null, 2)}\n`,
              'utf8'
            );
            fs.renameSync(tmpPath, targetPath);
          } finally {
            try {
              if (fs.existsSync(tmpPath)) {
                fs.unlinkSync(tmpPath);
              }
            } catch {
              // Best-effort temp file cleanup
            }
          }

          sendJson(res, 200, { ok: true, savedToDisk: true });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to save portfolio';
          sendJson(res, 500, { ok: false, error: message });
        }
      });

      server.middlewares.use('/__kurtaccess/inquiries', async (req, res) => {
        const body = await authenticateKurtAccessPost(req, res, expectedHash, authAttempts);
        if (!body) return;

        const { supabaseUrl, secretKey } = getSupabaseInquiryConfig(env);
        if (!supabaseUrl || !secretKey) {
          sendJson(res, 200, {
            ok: false,
            unconfigured: true,
            error:
              'Add SUPABASE_SECRET_KEY to .env.local to view and manage inquiries in /kurtaccess.',
          });
          return;
        }

        const base = supabaseUrl.replace(/\/+$/, '');
        const authHeaders: Record<string, string> = {
          apikey: secretKey,
          ...(secretKey.startsWith('sb_')
            ? {}
            : { Authorization: `Bearer ${secretKey}` }),
        };

        try {
          const action = typeof body.action === 'string' ? body.action : '';

          if (action === 'list') {
            const upstream = await fetch(
              `${base}/rest/v1/contact_inquiries?select=id,name,email,inquiry_type,message,status,source_origin,created_at&order=created_at.desc&limit=100`,
              { headers: authHeaders, signal: AbortSignal.timeout(8_000) }
            );
            if (!upstream.ok) {
              const details = await upstream.text().catch(() => '');
              sendJson(res, 502, {
                ok: false,
                error: `Supabase query failed (${upstream.status})${details ? `: ${details}` : ''}`,
              });
              return;
            }
            const inquiries = (await upstream.json()) as unknown[];
            sendJson(res, 200, { ok: true, inquiries });
            return;
          }

          const id =
            typeof body.id === 'number' && Number.isSafeInteger(body.id) && body.id > 0
              ? body.id
              : null;
          if (id === null) {
            sendJson(res, 400, { ok: false, error: 'Valid positive inquiry id is required.' });
            return;
          }

          if (action === 'update-status') {
            const status = typeof body.status === 'string' ? body.status : '';
            if (!VALID_INQUIRY_STATUSES.has(status)) {
              sendJson(res, 400, { ok: false, error: 'Invalid inquiry status.' });
              return;
            }
            const upstream = await fetch(
              `${base}/rest/v1/contact_inquiries?id=eq.${id}`,
              {
                method: 'PATCH',
                headers: {
                  ...authHeaders,
                  'Content-Type': 'application/json',
                  Prefer: 'return=representation',
                },
                body: JSON.stringify({ status }),
                signal: AbortSignal.timeout(8_000),
              }
            );
            if (!upstream.ok) {
              const details = await upstream.text().catch(() => '');
              sendJson(res, 502, {
                ok: false,
                error: `Failed to update status (${upstream.status})${details ? `: ${details}` : ''}`,
              });
              return;
            }
            const rows = (await upstream.json()) as unknown[];
            sendJson(res, 200, { ok: true, inquiry: rows[0] ?? null });
            return;
          }

          if (action === 'delete') {
            const upstream = await fetch(
              `${base}/rest/v1/contact_inquiries?id=eq.${id}`,
              {
                method: 'DELETE',
                headers: authHeaders,
                signal: AbortSignal.timeout(8_000),
              }
            );
            if (!upstream.ok) {
              const details = await upstream.text().catch(() => '');
              sendJson(res, 502, {
                ok: false,
                error: `Failed to delete inquiry (${upstream.status})${details ? `: ${details}` : ''}`,
              });
              return;
            }
            sendJson(res, 200, { ok: true, deletedId: id });
            return;
          }

          sendJson(res, 400, { ok: false, error: 'Unsupported action.' });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Failed to communicate with Supabase.';
          sendJson(res, 502, { ok: false, error: message });
        }
      });
    },
  };
}

const MAX_DEV_CONTACT_BYTES = 17 * 1024;

function contactDevPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'contact-api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/contact', async (req, res) => {
        if (env.SUPABASE_URL && !process.env.SUPABASE_URL) {
          process.env.SUPABASE_URL = env.SUPABASE_URL;
        }
        if (env.SUPABASE_PUBLISHABLE_KEY && !process.env.SUPABASE_PUBLISHABLE_KEY) {
          process.env.SUPABASE_PUBLISHABLE_KEY = env.SUPABASE_PUBLISHABLE_KEY;
        }
        if (env.RESEND_API_KEY && !process.env.RESEND_API_KEY) {
          process.env.RESEND_API_KEY = env.RESEND_API_KEY;
        }
        if (env.CONTACT_NOTIFY_EMAIL && !process.env.CONTACT_NOTIFY_EMAIL) {
          process.env.CONTACT_NOTIFY_EMAIL = env.CONTACT_NOTIFY_EMAIL;
        }
        if (env.RESEND_FROM_EMAIL && !process.env.RESEND_FROM_EMAIL) {
          process.env.RESEND_FROM_EMAIL = env.RESEND_FROM_EMAIL;
        }

        try {
          const method = (req.method ?? 'GET').toUpperCase();
          let mod: { default: { fetch: (r: Request) => Promise<Response> } };
          try {
            mod = (await server.ssrLoadModule('/api/contact.ts')) as typeof mod;
          } catch {
            mod = (await import('./api/contact.ts')) as typeof mod;
          }

          const chunks: Buffer[] = [];
          let totalBytes = 0;
          for await (const chunk of req) {
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            totalBytes += buf.length;
            if (totalBytes > MAX_DEV_CONTACT_BYTES) {
              sendJson(res, 413, { ok: false, error: 'Request payload too large.' });
              req.destroy();
              return;
            }
            chunks.push(buf);
          }

          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          const hasBody = method !== 'GET' && method !== 'HEAD';
          const webReq = new Request(
            `http://${req.headers.host ?? 'localhost'}${req.url ?? '/api/contact'}`,
            {
              method,
              headers,
              body: hasBody ? Buffer.concat(chunks) : undefined,
            }
          );

          const response = await mod.default.fetch(webReq);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const text = await response.text();
          res.end(text);
        } catch (err) {
          console.error('Dev /api/contact error:', err);
          sendJson(res, 500, { ok: false, error: 'Internal dev middleware error.' });
        }
      });
    },
  };
}

function githubDevPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'github-api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/github', async (req, res) => {
        if (env.GITHUB_TOKEN && !process.env.GITHUB_TOKEN) {
          process.env.GITHUB_TOKEN = env.GITHUB_TOKEN;
        }
        if (env.GITHUB_USERNAME && !process.env.GITHUB_USERNAME) {
          process.env.GITHUB_USERNAME = env.GITHUB_USERNAME;
        }

        try {
          const method = (req.method ?? 'GET').toUpperCase();
          let mod: { default: { fetch: (r: Request) => Promise<Response> } };
          try {
            mod = (await server.ssrLoadModule('/api/github.ts')) as typeof mod;
          } catch {
            mod = (await import('./api/github.ts')) as typeof mod;
          }

          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          const webReq = new Request(
            `http://${req.headers.host ?? 'localhost'}${req.url ?? '/api/github'}`,
            { method, headers }
          );

          const response = await mod.default.fetch(webReq);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const text = await response.text();
          res.end(text);
        } catch (err) {
          console.error('Dev /api/github error:', err);
          sendJson(res, 500, { ok: false, error: 'Internal dev middleware error.' });
        }
      });
    },
  };
}

function chatDevPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'chat-api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
          process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
        }
        if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
          process.env.GEMINI_MODEL = env.GEMINI_MODEL;
        }
        if (env.GEMINI_API_BASE_URL && !process.env.GEMINI_API_BASE_URL) {
          process.env.GEMINI_API_BASE_URL = env.GEMINI_API_BASE_URL;
        }

        try {
          const method = (req.method ?? 'GET').toUpperCase();
          let mod: { default: { fetch: (r: Request) => Promise<Response> } };
          try {
            mod = (await server.ssrLoadModule('/api/chat.ts')) as typeof mod;
          } catch {
            mod = (await import('./api/chat.ts')) as typeof mod;
          }

          const chunks: Buffer[] = [];
          let totalBytes = 0;
          for await (const chunk of req) {
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            totalBytes += buf.length;
            if (totalBytes > 10 * 1024) {
              sendJson(res, 413, { ok: false, error: 'Request payload too large.' });
              req.destroy();
              return;
            }
            chunks.push(buf);
          }

          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          const hasBody = method !== 'GET' && method !== 'HEAD';
          const webReq = new Request(
            `http://${req.headers.host ?? 'localhost'}${req.url ?? '/api/chat'}`,
            { method, headers, body: hasBody ? Buffer.concat(chunks) : undefined }
          );

          const response = await mod.default.fetch(webReq);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const isEventStream = response.headers
            .get('content-type')
            ?.includes('text/event-stream');
          if (isEventStream && response.body) {
            res.flushHeaders?.();
            const reader = response.body.getReader();
            const onClose = () => {
              void reader.cancel().catch(() => {});
            };
            res.on('close', onClose);
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && !res.writableEnded) {
                  res.write(value);
                }
              }
            } finally {
              res.off('close', onClose);
              if (!res.writableEnded) {
                res.end();
              }
            }
          } else {
            res.end(await response.text());
          }
        } catch (err) {
          console.error('Dev /api/chat error:', err);
          if (!res.headersSent) {
            sendJson(res, 500, { ok: false, error: 'Internal dev middleware error.' });
          } else if (!res.writableEnded) {
            res.end();
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      kurtaccessSavePlugin(env.VITE_ADMIN_KEY_HASH ?? '', env),
      contactDevPlugin(env),
      githubDevPlugin(env),
      chatDevPlugin(env),
    ],
    server: {
      watch: {
        ignored: ['**/dist/**'],
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom/client', 'lucide-react'],
    },
    build: {
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react/') ||
              id.includes('node_modules/scheduler')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons';
            }
            if (id.includes('node_modules/three')) {
              return 'three-lab';
            }
          },
        },
      },
    },
  };
});
