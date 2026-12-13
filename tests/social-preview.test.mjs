import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';
import portfolioJson from '../src/data/portfolio.json' with { type: 'json' };

let viteServer;
let buildSocialAccountData;
let computePreviewCoords;
let flattenContributionDays;
let formatLocalDayLabel;
let getGitHubAvatarUrl;

before(async () => {
  viteServer = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-test-social-preview',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  const mod = await viteServer.ssrLoadModule('/src/components/social/socialPreviewData.ts');
  buildSocialAccountData = mod.buildSocialAccountData;
  computePreviewCoords = mod.computePreviewCoords;
  flattenContributionDays = mod.flattenContributionDays;
  formatLocalDayLabel = mod.formatLocalDayLabel;
  getGitHubAvatarUrl = mod.getGitHubAvatarUrl;
});

after(async () => {
  await viteServer?.close();
});

describe('socialPreviewData', () => {
  it('builds real account data and resolves all local social assets on disk', () => {
    const github = buildSocialAccountData('github', portfolioJson);
    const linkedin = buildSocialAccountData('linkedin', portfolioJson);
    const facebook = buildSocialAccountData('facebook', portfolioJson);
    const instagram = buildSocialAccountData('instagram', portfolioJson);

    assert.equal(github?.username, 'kurtstanleydev');
    assert.equal(github?.avatarUrl, '/socials/github-avatar.jpg');
    assert.equal(github?.fallbackAvatarUrl, 'https://github.com/kurtstanleydev.png?size=160');
    assert.equal(github?.pronouns, 'he/him');

    assert.equal(linkedin?.handle, 'in/kurttalastas');
    assert.equal(linkedin?.avatarUrl, '/socials/linkedin-avatar.jpg');
    assert.match(linkedin?.headline ?? '', /National College of Science and Technology/);

    assert.equal(facebook?.handle, '@kurtstanley.talastas');
    assert.equal(facebook?.avatarUrl, '/socials/facebook-avatar.jpg');
    assert.equal(facebook?.bio, 'Ashyyy');
    assert.equal(facebook?.friendsLabel, '245 friends');

    assert.equal(instagram?.username, 'aint_kurt');
    assert.equal(instagram?.avatarUrl, '/socials/instagram-avatar.jpg');
    assert.equal(instagram?.bio, 'krung');
    assert.deepEqual(instagram?.igPosts, [
      '/socials/instagram-post-1.jpg',
      '/socials/instagram-post-2.jpg',
    ]);

    const assetPaths = [
      github.avatarUrl,
      linkedin.avatarUrl,
      facebook.avatarUrl,
      instagram.avatarUrl,
      ...instagram.igPosts,
    ];
    for (const rel of assetPaths) {
      const diskPath = join(process.cwd(), 'public', rel.replace(/^\/+/, ''));
      assert.ok(existsSync(diskPath), `Expected social asset on disk: ${rel}`);
    }
  });

  it('rejects empty or unsafe social URLs and validates GitHub avatar URLs', () => {
    const cloned = structuredClone(portfolioJson);
    cloned.contact.facebookUrl = '';
    cloned.contact.instagramUrl = 'javascript:alert(1)';
    assert.equal(buildSocialAccountData('facebook', cloned), null);
    assert.equal(buildSocialAccountData('instagram', cloned), null);
    assert.equal(
      getGitHubAvatarUrl('https://github.com/kurtstanleydev'),
      'https://github.com/kurtstanleydev.png?size=160'
    );
    assert.equal(getGitHubAvatarUrl('javascript:alert(1)'), null);
  });

  it('flattens GitHub weeks with Sunday weekday padding and formats local date labels', () => {
    const fallback = flattenContributionDays(undefined);
    assert.equal(fallback.length, 364);

    // 2026-01-07 is a Wednesday (UTC weekday 3) -> prepends 3 empty pad cells
    const padded = flattenContributionDays([
      [{ date: '2026-01-07', count: 4, level: 2 }],
    ]);
    assert.equal(padded.length, 4);
    assert.equal(padded[0].date, '');
    assert.equal(padded[3].date, '2026-01-07');
    assert.equal(formatLocalDayLabel('2026-01-07'), 'Jan 7, 2026');
  });

  it('computes viewport-clamped coordinates for top, bottom flip, and right placements', () => {
    const above = computePreviewCoords(
      { left: 600, right: 644, top: 420, bottom: 464, width: 44, height: 44 },
      420,
      148,
      'top',
      1280,
      800
    );
    assert.equal(above.side, 'top');
    assert.equal(above.x, 622 - 210);
    assert.equal(above.y, 420 - 148 - 12);

    const flipped = computePreviewCoords(
      { left: 600, right: 644, top: 60, bottom: 104, width: 44, height: 44 },
      304,
      176,
      'top',
      1280,
      800
    );
    assert.equal(flipped.side, 'bottom');
    assert.equal(flipped.y, 104 + 12);

    const right = computePreviewCoords(
      { left: 80, right: 440, top: 380, bottom: 426, width: 360, height: 46 },
      420,
      148,
      'right',
      1280,
      800
    );
    assert.equal(right.side, 'right');
    assert.equal(right.x, 440 + 14);
  });
});
