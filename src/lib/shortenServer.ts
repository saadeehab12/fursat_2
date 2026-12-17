const SHORTEN_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 500;

export function isAllowedShortenTarget(
  rawUrl: unknown,
  expectedHost: string | undefined
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2500) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const normalizedExpected = (expectedHost || '').split(':')[0].toLowerCase();

  let appUrlHost = '';
  if (process.env.APP_URL) {
    try {
      appUrlHost = new URL(process.env.APP_URL).hostname.toLowerCase();
    } catch {
      appUrlHost = '';
    }
  }

  let vercelUrlHost = '';
  if (process.env.VERCEL_URL) {
    vercelUrlHost = process.env.VERCEL_URL.toLowerCase();
  }

  const hostMatchesApp =
    (normalizedExpected && host === normalizedExpected) ||
    (appUrlHost && host === appUrlHost) ||
    (vercelUrlHost && host === vercelUrlHost);

  if (!hostMatchesApp) {
    return null;
  }

  const hash = parsed.hash || '';
  if (
    hash !== '#/' &&
    !hash.startsWith('#/p/') &&
    !hash.startsWith('#/g/') &&
    !hash.startsWith('#/demo')
  ) {
    return null;
  }

  return parsed.toString();
}

export async function shortenExternal(targetUrl: string): Promise<string> {
  const cached = SHORTEN_CACHE.get(targetUrl);
  if (cached) return cached;

  const encoded = encodeURIComponent(targetUrl);
  const providers: Array<{ endpoint: string; prefix: string }> = [
    {
      endpoint: `https://is.gd/create.php?format=simple&url=${encoded}`,
      prefix: 'https://is.gd/',
    },
    {
      endpoint: `https://tinyurl.com/api-create.php?url=${encoded}`,
      prefix: 'https://tinyurl.com/',
    },
  ];

  for (const provider of providers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const resp = await fetch(provider.endpoint, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'text/plain' },
      });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const body = (await resp.text()).trim();
      if (body.startsWith(provider.prefix) && body.length < 80 && !/\s/.test(body)) {
        if (SHORTEN_CACHE.size >= MAX_CACHE_ENTRIES) {
          const firstKey = SHORTEN_CACHE.keys().next().value;
          if (firstKey) SHORTEN_CACHE.delete(firstKey);
        }
        SHORTEN_CACHE.set(targetUrl, body);
        return body;
      }
    } catch {
      clearTimeout(timer);
    }
  }

  throw new Error('Link shortener service is temporarily unavailable.');
}
