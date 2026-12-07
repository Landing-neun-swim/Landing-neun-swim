import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import { BackendError } from './backend.js';
import { config } from './config.js';
import { accountRouter } from './routes/account.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import * as seo from './seo.js';
import { COOKIE, sessionFromToken } from './session.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

/** URL aset dengan versi berbasis isi file, sehingga aman di-cache 1 tahun. */
const assetCache = new Map();
function asset(p) {
  if (!assetCache.has(p)) {
    try {
      const hash = createHash('sha1').update(fs.readFileSync(path.join(publicDir, p))).digest('hex').slice(0, 8);
      assetCache.set(p, `${p}?v=${hash}`);
    } catch {
      assetCache.set(p, p);
    }
  }
  return assetCache.get(p);
}

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(root, 'views'));
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(compression());
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  if (req.query.v && (req.path.startsWith('/css/') || req.path.startsWith('/js/'))) {
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
  }
  next();
});
app.use(express.static(publicDir, { maxAge: '1d' }));
app.use(cookieParser());

app.use((req, res, next) => {
  res.locals.site = config;
  res.locals.sessionUser = sessionFromToken(req.cookies[COOKIE]);
  res.locals.asset = asset;
  next();
});

app.get('/health', (_req, res) => res.json({ status: 'UP' }));
app.use(publicRouter);
app.use(authRouter);
app.use(accountRouter);

app.use((_req, res) => {
  res.status(404).render('error', {
    message: 'Halaman yang Anda cari tidak ditemukan.',
    seo: seo.noindex('/error', 'Halaman Tidak Ditemukan - Neun Swimming'),
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const errorSeo = seo.noindex('/error', 'Terjadi Kendala - Neun Swimming');
  if (err instanceof BackendError) {
    if (err.status === 401) {
      res.clearCookie(COOKIE, { path: '/' });
      return res.redirect('/masuk');
    }
    const status = err.status === 404 || err.status === 409 ? err.status : 502;
    return res.status(status).render('error', { message: err.message, seo: errorSeo });
  }
  console.error('Kesalahan tak terduga:', err);
  res.status(500).render('error', { message: 'Terjadi kesalahan pada server. Silakan coba lagi.', seo: errorSeo });
});

export { app };

if (process.env.VERCEL !== '1') {
  app.listen(config.port, () => {
    console.log(`Neun landing berjalan di http://localhost:${config.port}`);
  });
}
