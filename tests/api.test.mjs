import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import contactHandler from '../api/contact.ts';
import githubHandler from '../api/github.ts';
import inquiriesHandler from '../api/inquiries.ts';

const ORIGINAL_ENV = {
  KURTACCESS_PASSWORD: process.env.KURTACCESS_PASSWORD,
  KURTACCESS_SESSION_SECRET: process.env.KURTACCESS_SESSION_SECRET,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  GITHUB_USERNAME: process.env.GITHUB_USERNAME,
};

function restoreEnv() {
  for (const [key, value] of Object.entries(ORIGINAL_ENV)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

function makeSameOriginPost(path, body, extraHeaders = {}) {
  return new Request(`https://kurt-stanley-portfolio.vercel.app${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://kurt-stanley-portfolio.vercel.app',
      Host: 'kurt-stanley-portfolio.vercel.app',
      'Sec-Fetch-Site': 'same-origin',
      'X-Forwarded-Proto': 'https',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}

afterEach(restoreEnv);

describe('api/inquiries', () => {
  it('rejects unsupported HTTP methods with 405', async () => {
    const res = await inquiriesHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/inquiries', {
        method: 'DELETE',
      })
    );
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, POST');
  });

  it('reports unconfigured when required env vars are absent', async () => {
    delete process.env.KURTACCESS_PASSWORD;
    delete process.env.ADMIN_PASSWORD;
    delete process.env.SUPABASE_SECRET_KEY;

    const res = await inquiriesHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/inquiries', {
        method: 'GET',
      })
    );
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.ok, false);
    assert.equal(json.unconfigured, true);
  });

  it('blocks cross-origin POST requests with 403', async () => {
    const res = await inquiriesHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
          Host: 'kurt-stanley-portfolio.vercel.app',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({ action: 'login', password: 'wrong' }),
      })
    );
    assert.equal(res.status, 403);
  });

  it('signs in, verifies HttpOnly SameSite=Lax cookie, rejects tampered cookies, and logs out', async () => {
    process.env.KURTACCESS_PASSWORD = 'test-strong-password-123';
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';

    const loginRes = await inquiriesHandler.fetch(
      makeSameOriginPost(
        '/api/inquiries',
        { action: 'login', password: 'test-strong-password-123' },
        { 'X-Forwarded-For': '203.0.113.10' }
      )
    );
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    assert.equal(loginJson.ok, true);

    const setCookie = loginRes.headers.get('set-cookie') ?? '';
    assert.match(setCookie, /kurtaccess_inbox=/);
    assert.match(setCookie, /Path=\//);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Secure/);

    const cookiePair = setCookie.split(';')[0];

    const checkValid = await inquiriesHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/inquiries', {
        method: 'GET',
        headers: { Cookie: cookiePair },
      })
    );
    assert.deepEqual(await checkValid.json(), { ok: true, authenticated: true });

    const checkTampered = await inquiriesHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/inquiries', {
        method: 'GET',
        headers: { Cookie: `${cookiePair}tampered` },
      })
    );
    assert.deepEqual(await checkTampered.json(), { ok: true, authenticated: false });

    const logoutRes = await inquiriesHandler.fetch(
      makeSameOriginPost('/api/inquiries', { action: 'logout' })
    );
    assert.equal(logoutRes.status, 200);
    assert.match(logoutRes.headers.get('set-cookie') ?? '', /Max-Age=0/);
  });

  it('rate-limits repeated invalid passwords per IP with 429', async () => {
    process.env.KURTACCESS_PASSWORD = 'test-strong-password-123';
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';

    for (let i = 0; i < 5; i += 1) {
      const res = await inquiriesHandler.fetch(
        makeSameOriginPost(
          '/api/inquiries',
          { action: 'login', password: 'wrong' },
          { 'X-Forwarded-For': '198.51.100.77' }
        )
      );
      assert.equal(res.status, 401);
    }

    const blocked = await inquiriesHandler.fetch(
      makeSameOriginPost(
        '/api/inquiries',
        { action: 'login', password: 'wrong' },
        { 'X-Forwarded-For': '198.51.100.77' }
      )
    );
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  });
});

describe('api/contact', () => {
  it('rejects GET with 405', async () => {
    const res = await contactHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/contact', {
        method: 'GET',
      })
    );
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'POST');
  });

  it('blocks cross-origin POST requests with 403', async () => {
    const res = await contactHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
          Host: 'kurt-stanley-portfolio.vercel.app',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({}),
      })
    );
    assert.equal(res.status, 403);
  });

  it('silently accepts honeypot submissions without external calls', async () => {
    const res = await contactHandler.fetch(
      makeSameOriginPost(
        '/api/contact',
        {
          name: 'Bot',
          email: 'bot@example.com',
          inquiryType: 'Role or Project Inquiry',
          message: 'Automated spam message content',
          website: 'https://spam.example',
        },
        { 'X-Forwarded-For': '203.0.113.55' }
      )
    );
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), { ok: true });
  });

  it('rejects invalid payloads with 400', async () => {
    const res = await contactHandler.fetch(
      makeSameOriginPost(
        '/api/contact',
        {
          name: 'A',
          email: 'not-an-email',
          inquiryType: 'Full-Time / Junior Role',
          message: 'short',
        },
        { 'X-Forwarded-For': '203.0.113.56' }
      )
    );
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.ok, false);
  });
});

describe('api/github', () => {
  it('rejects non-GET methods with 405 and invalid years with 400', async () => {
    const postRes = await githubHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/github', { method: 'POST' })
    );
    assert.equal(postRes.status, 405);

    const badYear = await githubHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/github?year=abc')
    );
    assert.equal(badYear.status, 400);

    const futureYear = await githubHandler.fetch(
      new Request('https://kurt-stanley-portfolio.vercel.app/api/github?year=2099')
    );
    assert.equal(futureYear.status, 400);
  });

  it('returns multi-year GraphQL activity with aggressive past-year caching', async () => {
    const originalFetch = globalThis.fetch;
    process.env.GITHUB_TOKEN = 'ghp_test_token';
    process.env.GITHUB_USERNAME = 'testyearuser';

    try {
      let seenVars = null;
      globalThis.fetch = async (_input, init) => {
        const parsed = JSON.parse(String(init?.body ?? '{}'));
        seenVars = parsed.variables;
        return Response.json({
          data: {
            user: {
              contributionsCollection: {
                contributionYears: [2027, 2026, 2025, 2024],
                contributionCalendar: {
                  totalContributions: 120,
                  weeks: [
                    {
                      contributionDays: [
                        { date: '2025-12-30', contributionCount: 4, contributionLevel: 'SECOND_QUARTILE' },
                        { date: '2025-12-31', contributionCount: 6, contributionLevel: 'THIRD_QUARTILE' },
                      ],
                    },
                  ],
                },
              },
            },
          },
        });
      };

      const res = await githubHandler.fetch(
        new Request('https://kurt-stanley-portfolio.vercel.app/api/github?year=2025')
      );
      assert.equal(res.status, 200);
      assert.match(res.headers.get('cache-control') ?? '', /s-maxage=604800/);
      assert.equal(seenVars?.from, '2025-01-01T00:00:00Z');
      assert.equal(seenVars?.to, '2025-12-31T23:59:59Z');

      const json = await res.json();
      assert.equal(json.ok, true);
      assert.equal(json.year, 2025);
      assert.deepEqual(json.availableYears, [2027, 2026, 2025, 2024]);
      assert.equal(json.longestStreak, 2);
      assert.equal(json.currentStreak, 0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
