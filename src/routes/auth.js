import express, { Router } from 'express';
import { backend, BackendError } from '../backend.js';
import { config } from '../config.js';
import * as seo from '../seo.js';
import { COOKIE, safeNext } from '../session.js';

export const authRouter = Router();

authRouter.get('/masuk', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.render('login', {
    next: safeNext(req.query.next),
    seo: seo.noindex('/masuk', 'Masuk dengan Google - Neun Swimming'),
  });
});

/**
 * Menerima Google ID token dari tombol "Sign in with Google" (dikirim sebagai JSON; header
 * Content-Type JSON memicu preflight CORS sehingga tidak bisa dipicu lintas situs), lalu
 * menyimpan JWT backend di cookie HttpOnly.
 */
authRouter.post('/auth/google', express.json({ limit: '20kb' }), async (req, res) => {
  try {
    const auth = await backend.login(req.body?.credential);
    res.cookie(COOKIE, auth.token, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 12 * 3600 * 1000,
    });
    res.json({ redirect: safeNext(req.body?.next) });
  } catch (e) {
    if (!(e instanceof BackendError)) throw e;
    res.status(e.status === 401 ? 401 : 502).json({ message: e.message });
  }
});

authRouter.post('/auth/login', express.json({ limit: '20kb' }), async (req, res) => {
  try {
    const auth = await backend.loginPassword(req.body?.email, req.body?.password);
    if (auth.user?.role !== 'USER') {
      return res.status(403).json({ message: 'Akun admin tidak boleh login di landing.' });
    }
    res.cookie(COOKIE, auth.token, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 12 * 3600 * 1000,
    });
    res.json({ redirect: safeNext(req.body?.next) });
  } catch (e) {
    if (!(e instanceof BackendError)) throw e;
    res.status(e.status === 401 ? 401 : 502).json({ message: e.message });
  }
});

authRouter.post('/keluar', (_req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.redirect('/');
});
