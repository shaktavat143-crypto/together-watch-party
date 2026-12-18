import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { getPublicConfig, mintToken } from './core.mjs';

const app = express();
const port = Number(process.env.PORT || 5174);

app.use(cors());
app.use(express.json());

// Tiny in-memory throttle: 40 token requests per IP per minute.
const hits = new Map();
function throttle(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = hits.get(ip) ?? { start: now, count: 0 };
  if (now - entry.start > 60_000) {
    entry.start = now;
    entry.count = 0;
  }
  entry.count += 1;
  hits.set(ip, entry);
  if (entry.count > 40) {
    return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  }
  next();
}

app.get('/api/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getPublicConfig());
});

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, configured: getPublicConfig().configured });
});

app.get('/api/token', throttle, async (req, res) => {
  try {
    const result = await mintToken(req.query.room, req.query.name);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (error) {
    const status = typeof error?.status === 'number' ? error.status : 500;
    if (status >= 500) console.error('[token] failed:', error);
    res.status(status).json({
      error: status >= 500 ? 'Could not create a room token. Check your LiveKit credentials.' : error.message,
    });
  }
});

// Serve the built app in production.
const distDir = path.resolve(fileURLToPath(new URL('../dist', import.meta.url)));
app.use(express.static(distDir));
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'), (error) => {
    if (error) res.status(404).send('Build the app first with npm run build.');
  });
});

app.listen(port, () => {
  console.log(`[api] ready on http://localhost:${port}${getPublicConfig().configured ? '' : ' (LiveKit not configured)'}`);
});
