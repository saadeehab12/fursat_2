import { isAllowedShortenTarget, shortenExternal } from '../src/lib/shortenServer';

type VercelReq = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const xfh = req.headers['x-forwarded-host'];
  const host = req.headers['host'];
  const reqHost = Array.isArray(xfh) ? xfh[0] : xfh || (Array.isArray(host) ? host[0] : host);

  let rawUrl: unknown;
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    rawUrl = (req.body as Record<string, unknown>).url;
  } else if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body) as Record<string, unknown>;
      rawUrl = parsed?.url;
    } catch {
      rawUrl = undefined;
    }
  }

  const safeUrl = isAllowedShortenTarget(rawUrl, reqHost);
  if (!safeUrl) {
    res.status(400).json({
      error: 'Only valid Fursat plan links from this site can be shortened.',
    });
    return;
  }

  try {
    const shortUrl = await shortenExternal(safeUrl);
    res.status(200).json({ shortUrl });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to shorten link right now.';
    res.status(502).json({ error: msg });
  }
}
