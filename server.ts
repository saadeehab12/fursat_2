import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SHORTEN_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 500;

export function isAllowedShortenTarget(rawUrl: unknown, expectedHost: string | undefined): string | null {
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

  // Block private / loopback / metadata hostnames unless matching the current request host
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

  const hostMatchesApp =
    (normalizedExpected && host === normalizedExpected) ||
    (appUrlHost && host === appUrlHost);

  if (!hostMatchesApp) {
    return null;
  }

  // Only shorten Fursat plan / demo / share hash routes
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

async function shortenExternal(targetUrl: string): Promise<string> {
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

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/shorten', async (req: Request, res: Response) => {
    const reqHost = req.get('x-forwarded-host') || req.get('host');
    const safeUrl = isAllowedShortenTarget(req.body?.url, reqHost);

    if (!safeUrl) {
      res.status(400).json({
        error: 'Only valid Fursat plan links from this site can be shortened.',
      });
      return;
    }

    try {
      const shortUrl = await shortenExternal(safeUrl);
      res.json({ shortUrl });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to shorten link right now.';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fursat server listening on http://0.0.0.0:${PORT}`);
  });
}

// Only boot the HTTP listener when run directly (not when imported by unit tests)
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
