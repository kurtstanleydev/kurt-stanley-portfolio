export function isKurtAccessPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized.toLowerCase() === '/kurtaccess';
}

export function isWrapped2026Path(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  return normalized === '/2026' || normalized === '/2026-wrapped';
}

export function clearProjectQueryParam(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('project')) return;
  url.searchParams.delete('project');
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`
  );
}

export function getInitialProjectId(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('project');
  } catch {
    return null;
  }
}

export function mapServiceToInquiryType(serviceTitle: string): string {
  const lower = serviceTitle.toLowerCase();
  if (
    lower.includes('full-time') ||
    lower.includes('full time') ||
    lower.includes('junior') ||
    lower.includes('ojt') ||
    lower.includes('intern')
  ) {
    return 'Full-Time / Junior Role';
  }
  if (lower.includes('role or project')) return 'Role or Project Inquiry';
  if (
    lower.includes('audit') ||
    lower.includes('debug') ||
    lower.includes('feature') ||
    lower.includes('rescue') ||
    lower.includes('performance')
  ) {
    return 'Codebase Audit / Feature Work';
  }
  if (
    lower.includes('marketing') ||
    lower.includes('frontend') ||
    lower.includes('site') ||
    lower.includes('redesign') ||
    lower.includes('landing')
  ) {
    return 'Website Redesign / Landing Page';
  }
  return 'Freelance Web Application';
}
