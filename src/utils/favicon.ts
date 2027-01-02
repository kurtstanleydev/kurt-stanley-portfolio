import { useEffect } from 'react';
import { BRAND_MARK_PATH } from '../components/BrandMark';

export type PortfolioFaviconVariant =
  | 'minimal'
  | 'lab'
  | 'v3'
  | 'exhibition'
  | 'wrapped';

function buildVariantSvg(
  variant: Exclude<PortfolioFaviconVariant, 'minimal'>,
  nonce: number
): string {
  const sigilTransform = 'translate(128 128) scale(0.88) translate(-128 -128)';

  if (variant === 'lab') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none"><!--v${nonce}--><rect width="256" height="256" rx="56" fill="#09090B"/><rect x="8" y="8" width="240" height="240" rx="48" stroke="#FF4D1C" stroke-width="14"/><g transform="translate(128 128) scale(0.82) translate(-128 -128)"><path fill="#F4F2ED" fill-rule="evenodd" d="${BRAND_MARK_PATH}"/></g><circle cx="206" cy="50" r="16" fill="#FF4D1C"/></svg>`;
  }

  if (variant === 'v3') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none"><!--v${nonce}--><rect width="256" height="256" rx="56" fill="#1A4BFF"/><g transform="${sigilTransform}"><path fill="#FAFAFA" fill-rule="evenodd" d="${BRAND_MARK_PATH}"/></g></svg>`;
  }

  if (variant === 'exhibition') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none"><!--v${nonce}--><rect width="256" height="256" rx="56" fill="#050508"/><path d="M28 72V44C28 35.2 35.2 28 44 28H72M184 28H212C220.8 28 228 35.2 228 44V72M228 184V212C228 220.8 220.8 228 212 228H184M72 228H44C35.2 228 28 220.8 28 212V184" stroke="#38BDF8" stroke-width="14" stroke-linecap="round"/><g transform="translate(128 128) scale(0.76) translate(-128 -128)"><path fill="#FAFAFA" fill-rule="evenodd" d="${BRAND_MARK_PATH}"/></g></svg>`;
  }

  // 'wrapped' — 2026 editorial ivory paper + crimson/vermilion ink
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="none"><!--v${nonce}--><rect width="256" height="256" rx="56" fill="#F6F3EC"/><rect x="8" y="8" width="240" height="240" rx="48" stroke="#D9381E" stroke-width="12"/><g transform="translate(128 128) scale(0.84) translate(-128 -128)"><path fill="#D9381E" fill-rule="evenodd" d="${BRAND_MARK_PATH}"/></g></svg>`;
}

const activeStack: Array<{ id: number; variant: PortfolioFaviconVariant }> = [];
let nextEntryId = 1;
let swapNonce = 1;
let appliedVariant: PortfolioFaviconVariant = 'minimal';

function applyActiveFavicon(): void {
  if (typeof document === 'undefined') return;
  const current =
    activeStack.length > 0 ? activeStack[activeStack.length - 1].variant : 'minimal';
  if (current === appliedVariant) return;
  appliedVariant = current;

  const nonce = swapNonce++;
  const href =
    current === 'minimal'
      ? `/favicon.svg?v=2-${nonce}`
      : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildVariantSvg(current, nonce))}`;

  const existingIcons = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"]'
  );
  existingIcons.forEach((el) => el.remove());

  const nextLink = document.createElement('link');
  nextLink.rel = 'icon';
  nextLink.type = 'image/svg+xml';
  nextLink.dataset.dynamicFavicon = current;
  nextLink.href = href;
  document.head.appendChild(nextLink);
}

export function usePortfolioFavicon(variant: PortfolioFaviconVariant | null): void {
  useEffect(() => {
    if (!variant) return;
    const id = nextEntryId++;
    activeStack.push({ id, variant });
    applyActiveFavicon();
    return () => {
      const idx = activeStack.findIndex((entry) => entry.id === id);
      if (idx !== -1) activeStack.splice(idx, 1);
      applyActiveFavicon();
    };
  }, [variant]);
}
