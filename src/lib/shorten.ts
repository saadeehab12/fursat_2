const CACHE_KEY = 'fursat:shortlinks:v1';

function readCachedShortUrl(fullUrl: string): string | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    const hit = map?.[fullUrl];
    return typeof hit === 'string' && hit.startsWith('https://') ? hit : null;
  } catch {
    return null;
  }
}

function writeCachedShortUrl(fullUrl: string, shortUrl: string): void {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[fullUrl] = shortUrl;
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getCachedShortUrl(fullUrl: string): string | null {
  return readCachedShortUrl(fullUrl);
}

export async function shortenPlanUrl(fullUrl: string): Promise<string> {
  const cached = readCachedShortUrl(fullUrl);
  if (cached) return cached;

  const resp = await fetch('/api/shorten', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: fullUrl }),
  });

  if (!resp.ok) {
    let msg = 'Could not shorten link right now.';
    try {
      const errBody = (await resp.json()) as { error?: string };
      if (errBody?.error) msg = errBody.error;
    } catch {
      // ignore json error
    }
    throw new Error(msg);
  }

  const data = (await resp.json()) as { shortUrl?: string };
  if (!data?.shortUrl || !data.shortUrl.startsWith('https://')) {
    throw new Error('Unexpected response from link shortener.');
  }

  writeCachedShortUrl(fullUrl, data.shortUrl);
  return data.shortUrl;
}
