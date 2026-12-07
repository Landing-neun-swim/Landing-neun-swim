import express, { Router } from 'express';
import { backend, BackendError, getInfo } from '../backend.js';
import { decorate, todayJakarta } from '../format.js';
import * as seo from '../seo.js';
import { COOKIE, safeNext } from '../session.js';

export const accountRouter = Router();

const FIELDS = [
  'participantName', 'birthDate', 'gender', 'phone', 'address', 'program', 'swimLevel',
  'emergencyName', 'emergencyPhone', 'medicalNotes',
];

/** Halaman di sini memerlukan login; belum login diarahkan ke /masuk lalu kembali ke halaman semula. */
function requireLogin(req, res, next) {
  if (!res.locals.sessionUser) {
    return res.redirect(`/masuk?next=${encodeURIComponent(safeNext(req.originalUrl))}`);
  }
  req.token = req.cookies[COOKIE];
  res.set('Cache-Control', 'no-store');
  next();
}

function parseId(value) {
  if (!/^\d{1,15}$/.test(value)) throw new BackendError(404, 'Pendaftaran tidak ditemukan.');
  return Number(value);
}

const formPage = (extra) => ({
  seo: seo.noindex('/daftar', 'Formulir Pendaftaran - Neun Swimming'),
  today: todayJakarta(),
  formError: null,
  ...extra,
});

accountRouter.get('/daftar', requireLogin, async (_req, res) => {
  res.render('form', formPage({ info: await getInfo(), values: {}, errors: {} }));
});

accountRouter.post('/daftar', requireLogin, express.urlencoded({ extended: false, limit: '50kb' }), async (req, res) => {
  const values = {};
  for (const f of FIELDS) values[f] = typeof req.body?.[f] === 'string' ? req.body[f].trim() : '';
  try {
    const created = await backend.create(req.token, values);
    res.redirect(`/pembayaran/${created.id}`);
  } catch (e) {
    if (!(e instanceof BackendError) || e.status !== 400) throw e;
    const hasFields = Object.keys(e.fieldErrors).length > 0;
    res.status(400).render('form', formPage({
      info: await getInfo(),
      values,
      errors: e.fieldErrors,
      formError: hasFields ? null : e.message,
    }));
  }
});

accountRouter.get('/pembayaran/:id', requireLogin, async (req, res) => {
  const id = parseId(req.params.id);
  let reg = await backend.get(req.token, id);
  if (reg.status === 'PENDING_PAYMENT') {
    // Selaraskan dulu: pembayaran yang baru selesai mungkin belum tercatat lewat webhook.
    reg = await backend.sync(req.token, id);
  }
  let payError = null;
  if (reg.payable && !reg.snapToken) {
    try {
      reg = await backend.pay(req.token, id);
    } catch (e) {
      if (!(e instanceof BackendError)) throw e;
      payError = e.message;
    }
  }
  res.render('payment', {
    reg: decorate(reg),
    info: await getInfo(),
    payError,
    seo: seo.noindex(`/pembayaran/${id}`, `Pembayaran ${reg.regNumber} - Neun Swimming`),
  });
});

/** Dipanggil JavaScript browser setelah Snap selesai, untuk menarik status terbaru dari Midtrans. */
accountRouter.post('/pembayaran/:id/sync', requireLogin, async (req, res) => {
  const reg = await backend.sync(req.token, parseId(req.params.id));
  res.json({ status: reg.status, paid: reg.status === 'PAID' });
});

accountRouter.get('/akun', requireLogin, async (req, res) => {
  let list = await backend.mine(req.token);
  // Midtrans mengarahkan pengguna kembali ke sini setelah bayar: segarkan status yang masih menunggu.
  const waiting = list.filter((r) => r.status === 'PENDING_PAYMENT' && r.payable).slice(0, 5);
  if (waiting.length > 0) {
    await Promise.allSettled(waiting.map((r) => backend.sync(req.token, r.id)));
    list = await backend.mine(req.token);
  }
  res.render('account', {
    registrations: list.map(decorate),
    seo: seo.noindex('/akun', 'Akun Saya - Neun Swimming'),
  });
});

accountRouter.get('/bukti/:id', requireLogin, async (req, res) => {
  const id = parseId(req.params.id);
  const pdf = await backend.receipt(req.token, id);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="Bukti-Pendaftaran-${id}.pdf"`,
    'Content-Length': pdf.length,
  });
  res.send(pdf);
});
