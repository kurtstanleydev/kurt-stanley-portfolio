import { memo, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AtSign, GraduationCap, MapPin } from 'lucide-react';
import type { ContributionDay, GitHubActivityPayload } from '../../utils/githubClient';
import {
  flattenContributionDays,
  formatLocalDayLabel,
  type SocialAccountData,
  type SocialPlatformId,
} from './socialPreviewData';

const CARD_BASE = 'max-w-[calc(100vw-1.5rem)]';

const GITHUB_LEVEL_CLASSES = [
  'bg-[#ebedf0] dark:bg-[#161b22]',
  'bg-[#9be9a8] dark:bg-[#0e4429]',
  'bg-[#40c463] dark:bg-[#006d32]',
  'bg-[#30a14e] dark:bg-[#26a641]',
  'bg-[#216e39] dark:bg-[#39d353]',
] as const;

const TIP_HALF_WIDTH = 96;

function AccountAvatar({
  src,
  fallbackSrc,
  initials,
  className,
}: {
  src: string;
  fallbackSrc?: string;
  initials: string;
  className: string;
}) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'initials'>('primary');
  const activeSrc = stage === 'primary' ? src : stage === 'fallback' ? fallbackSrc : undefined;

  if (activeSrc) {
    return (
      <img
        src={activeSrc}
        alt=""
        width={64}
        height={64}
        decoding="async"
        onError={() => {
          if (stage === 'primary' && fallbackSrc) {
            setStage('fallback');
          } else {
            setStage('initials');
          }
        }}
        className={`${className} bg-zinc-200 object-cover dark:bg-zinc-800`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} inline-flex items-center justify-center bg-zinc-950 font-mono text-xs font-medium tracking-[-0.02em] text-white dark:bg-zinc-100 dark:text-zinc-950`}
    >
      {initials}
    </span>
  );
}

interface HeatmapTip {
  x: number;
  y: number;
  text: string;
}

function GitHubHeatmap({ days, label }: { days: ContributionDay[]; label: string }) {
  const [tip, setTip] = useState<HeatmapTip | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const lastDayIdxRef = useRef<number | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-day]');
    const idx = cell ? Number(cell.dataset.day) : null;
    if (idx === lastDayIdxRef.current) return;
    lastDayIdxRef.current = idx;

    const day = idx !== null ? days[idx] : undefined;
    if (!cell || !day?.date) {
      setTip(null);
      return;
    }
    setTip({
      x: cell.offsetLeft + cell.offsetWidth / 2,
      y: cell.offsetTop,
      text: `${day.count} contribution${day.count === 1 ? '' : 's'} on ${formatLocalDayLabel(day.date)}`,
    });
  };

  return (
    <div className="relative mt-2.5">
      <div
        ref={gridRef}
        role="img"
        aria-label={label}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          lastDayIdxRef.current = null;
          setTip(null);
        }}
        className="grid grid-flow-col grid-rows-7 gap-[2px]"
      >
        {days.map((day, idx) => (
          <span
            key={day.date || idx}
            data-day={idx}
            aria-hidden="true"
            className={`size-[5px] rounded-[1px] ${
              GITHUB_LEVEL_CLASSES[day.level] ?? GITHUB_LEVEL_CLASSES[0]
            }`}
          />
        ))}
      </div>

      {tip && (
        <div
          role="tooltip"
          style={{
            left: Math.min(
              Math.max(tip.x, TIP_HALF_WIDTH),
              Math.max(TIP_HALF_WIDTH, (gridRef.current?.offsetWidth ?? 0) - TIP_HALF_WIDTH)
            ),
            top: tip.y,
          }}
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+6px)] whitespace-nowrap rounded-md bg-zinc-950 px-2 py-1 font-mono text-[10.5px] leading-none text-white shadow-md dark:bg-zinc-100 dark:text-zinc-950"
        >
          {tip.text}
        </div>
      )}
    </div>
  );
}

/** Matches Kurt's actual GitHub profile (github.com/kurtstanleydev) with live heatmap. */
function GithubAccountCard({
  account,
  githubActivity,
  onCtaClick,
}: {
  account: SocialAccountData;
  githubActivity: GitHubActivityPayload | null;
  onCtaClick: (id: SocialPlatformId) => void;
}) {
  const days = useMemo(
    () => flattenContributionDays(githubActivity?.weeks),
    [githubActivity]
  );

  const caption = githubActivity
    ? `${githubActivity.totalContributions.toLocaleString()} contributions in the last year`
    : 'Contributions in the last year';

  return (
    <div className={`${CARD_BASE} w-[420px] p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <AccountAvatar
            src={account.avatarUrl}
            fallbackSrc={account.fallbackAvatarUrl}
            initials={account.initials}
            className="size-11 shrink-0 rounded-full ring-1 ring-zinc-950/10 dark:ring-white/15"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
              {account.displayName}
            </p>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {account.username}
              {account.pronouns ? ` · ${account.pronouns}` : ''}
            </p>
          </div>
        </div>

        <a
          href={account.href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          onClick={() => onCtaClick('github')}
          className="shrink-0 rounded-md border border-zinc-950/15 bg-[#F6F8FA] px-3 py-1 text-xs font-medium text-zinc-900 transition-colors hover:bg-zinc-200/70 dark:border-white/15 dark:bg-[#21262D] dark:text-zinc-100 dark:hover:bg-[#30363D]"
        >
          Follow
        </a>
      </div>

      {account.bio && (
        <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          {account.bio}
        </p>
      )}

      <p className="mt-2.5 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
        {caption}
      </p>

      <GitHubHeatmap days={days} label={caption} />
    </div>
  );
}

/** Matches Kurt's actual LinkedIn profile banner (slate-blue geometric arc), photo, and school headline. */
function LinkedinAccountCard({
  account,
  onCtaClick,
}: {
  account: SocialAccountData;
  onCtaClick: (id: SocialPlatformId) => void;
}) {
  return (
    <div className={`${CARD_BASE} w-[320px]`}>
      {/* LinkedIn default two-tone slate geometric arc cover matching linkedin.com/in/kurttalastas */}
      <div
        aria-hidden="true"
        className="relative h-14 overflow-hidden rounded-t-2xl bg-[#BFD3D6] dark:bg-[#334147]"
      >
        <svg
          viewBox="0 0 320 56"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <rect width="320" height="56" className="fill-[#BFD3D6] dark:fill-[#334147]" />
          <path
            d="M0 0 H192 A140 140 0 0 1 206 56 H0 Z"
            className="fill-[#A0B4B7] dark:fill-[#273237]"
          />
          <rect x="220" y="0" width="100" height="56" className="fill-[#CFDDE0] dark:fill-[#3B4A51]" />
        </svg>
      </div>

      <div className="px-4 pb-4">
        <AccountAvatar
          src={account.avatarUrl}
          initials={account.initials}
          className="relative z-10 -mt-7 size-14 rounded-full border-4 border-white dark:border-[#111113]"
        />
        <p className="mt-2 truncate text-sm font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
          {account.displayName}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-zinc-700 dark:text-zinc-300">
          {account.headline}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[11.5px] text-zinc-500 dark:text-zinc-400">
            {account.location}
          </p>
          <a
            href={account.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            onClick={() => onCtaClick('linkedin')}
            className="shrink-0 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#004182] active:scale-[0.97]"
          >
            Connect
          </a>
        </div>
      </div>
    </div>
  );
}

/** Matches Kurt's actual Facebook profile (facebook.com/kurtstanley.talastas). */
function FacebookAccountCard({
  account,
  onCtaClick,
}: {
  account: SocialAccountData;
  onCtaClick: (id: SocialPlatformId) => void;
}) {
  return (
    <div className={`${CARD_BASE} w-[316px]`}>
      {/* Matches Kurt's minimalist dark Facebook cover */}
      <div
        aria-hidden="true"
        className="h-14 rounded-t-2xl bg-gradient-to-b from-[#242526] via-[#1C1D1E] to-[#141516]"
      />
      <div className="px-4 pb-4">
        <div className="flex items-end justify-between gap-2">
          <AccountAvatar
            src={account.avatarUrl}
            initials={account.initials}
            className="relative z-10 -mt-7 size-14 rounded-full border-4 border-white dark:border-[#111113]"
          />
          <a
            href={account.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            onClick={() => onCtaClick('facebook')}
            className="mt-2 shrink-0 rounded-md bg-[#1877F2] px-3.5 py-1.5 text-xs font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#166FE5] active:scale-[0.97]"
          >
            View Profile
          </a>
        </div>

        <p className="mt-2 truncate text-sm font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
          {account.displayName}
        </p>

        <div className="mt-0.5 flex items-center gap-1.5 text-xs">
          {account.friendsLabel && (
            <span className="font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
              {account.friendsLabel}
            </span>
          )}
          {account.friendsLabel && account.bio && (
            <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
              ·
            </span>
          )}
          {account.bio && (
            <span className="truncate text-zinc-700 dark:text-zinc-300">{account.bio}</span>
          )}
        </div>

        <div className="mt-2 space-y-1 text-[11.5px] text-zinc-500 dark:text-zinc-400">
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            <span className="truncate">Lives in {account.location}</span>
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            <span className="truncate">{account.school}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/** Matches Kurt's actual Instagram profile (instagram.com/aint_kurt) with real avatar, stats, bio, and 2 posts. */
function InstagramAccountCard({
  account,
  onCtaClick,
}: {
  account: SocialAccountData;
  onCtaClick: (id: SocialPlatformId) => void;
}) {
  return (
    <div className={`${CARD_BASE} w-[316px] p-4`}>
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <AccountAvatar
            src={account.avatarUrl}
            initials={account.initials}
            className="size-11 shrink-0 rounded-full ring-1 ring-zinc-950/10 dark:ring-white/15"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-[-0.015em] text-zinc-950 dark:text-zinc-50">
              {account.username}
            </p>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {account.displayName}
            </p>
          </div>
        </div>

        <a
          href={account.href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          onClick={() => onCtaClick('instagram')}
          className="shrink-0 rounded-lg bg-[#0095F6] px-3.5 py-1.5 text-xs font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#1877F2] active:scale-[0.97]"
        >
          Follow
        </a>
      </div>

      {account.igStats && (
        <div className="mt-2.5 flex items-center gap-3.5 text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
          <span>
            <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
              {account.igStats.posts}
            </strong>{' '}
            posts
          </span>
          <span>
            <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
              {account.igStats.followers}
            </strong>{' '}
            followers
          </span>
          <span>
            <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
              {account.igStats.following}
            </strong>{' '}
            following
          </span>
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        {account.bio && (
          <span className="truncate text-zinc-800 dark:text-zinc-200">{account.bio}</span>
        )}
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-zinc-950/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300">
          <AtSign className="h-3 w-3" aria-hidden="true" />
          <span>{account.username}</span>
        </span>
      </div>

      {account.igPosts && account.igPosts.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-1 overflow-hidden rounded-lg">
          {account.igPosts.map((src, idx) => (
            <div
              key={src}
              className="aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-zinc-900"
            >
              <img
                src={src}
                alt=""
                width={150}
                height={112}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top"
                aria-label={`Instagram post ${idx + 1}`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface SocialPlatformCardProps {
  account: SocialAccountData;
  githubActivity: GitHubActivityPayload | null;
  onCtaClick: (id: SocialPlatformId) => void;
}

export const SocialPlatformCard = memo(function SocialPlatformCard({
  account,
  githubActivity,
  onCtaClick,
}: SocialPlatformCardProps) {
  switch (account.id) {
    case 'github':
      return (
        <GithubAccountCard
          account={account}
          githubActivity={githubActivity}
          onCtaClick={onCtaClick}
        />
      );
    case 'linkedin':
      return <LinkedinAccountCard account={account} onCtaClick={onCtaClick} />;
    case 'facebook':
      return <FacebookAccountCard account={account} onCtaClick={onCtaClick} />;
    case 'instagram':
      return <InstagramAccountCard account={account} onCtaClick={onCtaClick} />;
  }
});
