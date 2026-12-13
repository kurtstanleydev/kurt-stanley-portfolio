import type { PortfolioData } from '../../data/portfolio';
import type { ContributionDay, ContributionLevel } from '../../utils/githubClient';
import { safeHref } from '../../utils/url';

export type SocialPlatformId = 'github' | 'linkedin' | 'facebook' | 'instagram';
export type PreviewSide = 'top' | 'bottom' | 'right';

export interface SocialAccountData {
  id: SocialPlatformId;
  label: string;
  username: string;
  handle: string;
  displayName: string;
  href: string;
  avatarUrl: string;
  fallbackAvatarUrl?: string;
  initials: string;
  pronouns?: string;
  bio?: string;
  headline: string;
  location: string;
  school: string;
  friendsLabel?: string;
  igStats?: { posts: number; followers: number; following: number };
  igPosts?: readonly string[];
}

export interface TriggerBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PreviewCoords {
  x: number;
  y: number;
  side: PreviewSide;
}

export const PREVIEW_GAP = 12;
export const PREVIEW_RIGHT_GAP = 14;
export const EMPTY_YEAR_DAYS = 364;

const PLATFORM_AVATARS: Record<SocialPlatformId, string> = {
  github: '/socials/github-avatar.jpg',
  linkedin: '/socials/linkedin-avatar.jpg',
  facebook: '/socials/facebook-avatar.jpg',
  instagram: '/socials/instagram-avatar.jpg',
};

const INSTAGRAM_POSTS = [
  '/socials/instagram-post-1.jpg',
  '/socials/instagram-post-2.jpg',
] as const;

export function extractSocialUsername(url: string, id: SocialPlatformId): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] ?? '';
    if (!last) return '';
    if (id === 'linkedin') {
      return last.replace(/-[a-z0-9]{6,}$/i, '');
    }
    return last.replace(/^@/, '');
  } catch {
    return '';
  }
}

export function formatSocialHandle(url: string, id: SocialPlatformId): string {
  const username = extractSocialUsername(url, id);
  if (!username) return id;
  if (id === 'linkedin') return `in/${username}`;
  return `@${username}`;
}

export function getShortLocation(location: string): string {
  return location.split('/')[0]?.trim() || location.trim();
}

export function getGitHubAvatarUrl(githubUrl: string): string | null {
  const safe = safeHref(githubUrl);
  if (!safe) return null;
  const username = extractSocialUsername(safe, 'github');
  if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) return null;
  return `https://github.com/${encodeURIComponent(username)}.png?size=160`;
}

export function flattenContributionDays(
  weeks: ContributionDay[][] | undefined
): ContributionDay[] {
  if (!weeks || weeks.length === 0) {
    return Array.from({ length: EMPTY_YEAR_DAYS }, () => ({
      date: '',
      count: 0,
      level: 0 as ContributionLevel,
    }));
  }
  const flat: ContributionDay[] = [];
  const firstDay = weeks[0]?.[0];
  if (firstDay?.date) {
    const weekday = new Date(`${firstDay.date}T00:00:00Z`).getUTCDay();
    for (let pad = 0; pad < weekday; pad += 1) {
      flat.push({ date: '', count: 0, level: 0 });
    }
  }
  for (const week of weeks) {
    for (const day of week) {
      flat.push(day);
    }
  }
  return flat.length > 0 ? flat.slice(-371) : [];
}

export function formatLocalDayLabel(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return iso;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function buildSocialAccountData(
  id: SocialPlatformId,
  portfolio: PortfolioData
): SocialAccountData | null {
  const { contact, profile } = portfolio;
  const rawUrl =
    id === 'github'
      ? contact.githubUrl
      : id === 'linkedin'
        ? contact.linkedinUrl
        : id === 'facebook'
          ? contact.facebookUrl ?? ''
          : contact.instagramUrl ?? '';

  const href = safeHref(rawUrl);
  if (!href) return null;

  const username = extractSocialUsername(href, id);
  const fullDisplayName = 'Kurt Stanley Talastas';
  const school = 'National College of Science and Technology';

  switch (id) {
    case 'github':
      return {
        id,
        label: 'GitHub',
        username,
        handle: formatSocialHandle(href, id),
        displayName: fullDisplayName,
        href,
        avatarUrl: PLATFORM_AVATARS.github,
        fallbackAvatarUrl: getGitHubAvatarUrl(contact.githubUrl) ?? undefined,
        initials: profile.initials,
        pronouns: 'he/him',
        bio: 'Aspiring Developer from the Philippines. Constantly learning despite under pressure, AI, WebDev, MobDev, technologies.',
        headline: profile.role,
        location: getShortLocation(profile.location),
        school,
      };
    case 'linkedin':
      return {
        id,
        label: 'LinkedIn',
        username,
        handle: formatSocialHandle(href, id),
        displayName: fullDisplayName,
        href,
        avatarUrl: PLATFORM_AVATARS.linkedin,
        initials: profile.initials,
        headline: 'Student at National College of Science and Technology - Dasmariñas City, Cavite',
        location: 'Dasmariñas, Calabarzon, Philippines',
        school,
      };
    case 'facebook':
      return {
        id,
        label: 'Facebook',
        username,
        handle: formatSocialHandle(href, id),
        displayName: fullDisplayName,
        href,
        avatarUrl: PLATFORM_AVATARS.facebook,
        initials: profile.initials,
        bio: 'Ashyyy',
        friendsLabel: '245 friends',
        headline: profile.role,
        location: 'Dasmariñas, Cavite',
        school,
      };
    case 'instagram':
      return {
        id,
        label: 'Instagram',
        username,
        handle: formatSocialHandle(href, id),
        displayName: fullDisplayName,
        href,
        avatarUrl: PLATFORM_AVATARS.instagram,
        initials: profile.initials,
        bio: 'krung',
        headline: profile.role,
        location: 'Dasmariñas, Cavite',
        school,
        igStats: { posts: 2, followers: 59, following: 44 },
        igPosts: INSTAGRAM_POSTS,
      };
  }
}

/**
 * Computes fixed viewport coordinates for the morphing preview panel,
 * centering on horizontal rows, sitting beside vertical lists when space allows,
 * and clamping cleanly inside viewport edges.
 */
export function computePreviewCoords(
  trigger: TriggerBox,
  cardWidth: number,
  cardHeight: number,
  preferredSide: 'top' | 'right',
  viewportWidth: number,
  viewportHeight: number,
  margin = 12
): PreviewCoords {
  const clampX = (rawX: number) =>
    Math.max(margin, Math.min(rawX, viewportWidth - margin - cardWidth));
  const clampY = (rawY: number) =>
    Math.max(margin, Math.min(rawY, viewportHeight - margin - cardHeight));

  if (preferredSide === 'right') {
    const rightX = trigger.right + PREVIEW_RIGHT_GAP;
    if (rightX + cardWidth + margin <= viewportWidth) {
      const centerY = trigger.top + trigger.height / 2;
      return {
        x: rightX,
        y: clampY(centerY - cardHeight / 2),
        side: 'right',
      };
    }
  }

  const centerX = trigger.left + trigger.width / 2;
  const topY = trigger.top - cardHeight - PREVIEW_GAP;
  if (topY >= margin) {
    return {
      x: clampX(centerX - cardWidth / 2),
      y: topY,
      side: 'top',
    };
  }

  return {
    x: clampX(centerX - cardWidth / 2),
    y: clampY(trigger.bottom + PREVIEW_GAP),
    side: 'bottom',
  };
}
