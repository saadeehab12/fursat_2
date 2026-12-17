export type Route =
  | { name: 'home' }
  | { name: 'plan'; id: string }
  | { name: 'legacy'; payload: string }
  | { name: 'demo'; variant: 'standard' | '247' }
  | { name: 'notfound' };

export function parseRoute(hash: string = window.location.hash): Route {
  const clean = hash.replace(/^#/, '') || '/';
  if (clean === '/' || clean === '' || clean === '/how-it-works') {
    return { name: 'home' };
  }
  if (clean === '/demo') {
    return { name: 'demo', variant: 'standard' };
  }
  if (clean === '/demo-247') {
    return { name: 'demo', variant: '247' };
  }
  const planMatch = clean.match(/^\/p\/([a-z0-9]{4,16})$/);
  if (planMatch) {
    return { name: 'plan', id: planMatch[1] };
  }
  const legacyMatch = clean.match(/^\/g\/([A-Za-z0-9_-]+)$/);
  if (legacyMatch) {
    return { name: 'legacy', payload: legacyMatch[1] };
  }
  return { name: 'notfound' };
}

export function navigate(hashPath: string): void {
  const normalized = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
  if (window.location.hash === normalized) return;
  window.location.hash = normalized;
}

export function buildPlanUrl(planId: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/p/${planId}`;
}
