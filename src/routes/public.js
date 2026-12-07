import { Router } from 'express';
import { getInfo, } from '../backend.js';
import { config } from '../config.js';
import { money } from '../format.js';
import * as seo from '../seo.js';

export const publicRouter = Router();

const HOME_DESC =
  'Daftar Kompetisi renang online di Neun Swimming untuk anak, remaja, dan dewasa. ' +
  'Login dengan Google, isi formulir, bayar via Midtrans, dan terima bukti pendaftaran otomatis.';

publicRouter.get('/', async (_req, res) => {
  const info = await getInfo();
  res.render('home', {
    info,
    feeText: money(info.registrationFee),
    seo: seo.page(
      '/',
      'Neun Swimming - Pendaftaran Kompetisi Renang Online untuk Anak, Remaja & Dewasa',
      HOME_DESC,
      seo.homeJsonLd(HOME_DESC)
    ),
  });
});

publicRouter.get('/program', async (_req, res) => {
  const info = await getInfo();
  const feeText = money(info.registrationFee);
  res.render('program', {
    info,
    feeText,
    seo: seo.page(
      '/program',
      'Program Kompetisi Renang - Neun Swimming',
      `Program Kompetisi renang Neun Swimming: kelas anak, remaja, dewasa, dan privat untuk level pemula hingga mahir. Biaya pendaftaran ${feeText}.`,
      [seo.breadcrumb('Program Renang', '/program')]
    ),
  });
});

publicRouter.get('/faq', async (_req, res) => {
  const info = await getInfo();
  const faqs = [
    {
      question: 'Bagaimana cara mendaftar Kompetisi renang di Neun Swimming?',
      answer: 'Masuk dengan akun Google, isi formulir pendaftaran, lalu bayar biaya administrasi melalui Midtrans.',
    },
    {
      question: 'Berapa biaya administrasi pendaftaran?',
      answer: `Biaya administrasi pendaftaran adalah ${money(info.registrationFee)} per pendaftaran.`,
    },
    {
      question: 'Berapa lama batas waktu pembayaran?',
      answer: `Anda dapat mendaftar terlebih dahulu, namun pembayaran wajib dilakukan dalam ${info.paymentWindowHours} jam sejak pendaftaran dibuat. Setelah itu pendaftaran kedaluwarsa.`,
    },
    {
      question: 'Metode pembayaran apa yang tersedia?',
      answer:
        'Pembayaran diproses oleh Midtrans, termasuk transfer bank virtual account, QRIS, dan e-wallet sesuai yang aktif pada akun Midtrans kami.',
    },
    {
      question: 'Di mana saya mendapatkan bukti pendaftaran?',
      answer:
        'Setelah pembayaran lunas, bukti pendaftaran dan pembayaran dalam format PDF dapat diunduh dari halaman Akun Saya dan dikirim ke email Google Anda.',
    },
    {
      question: 'Apakah anak boleh mendaftar sendiri?',
      answer:
        'Pendaftaran anak dilakukan oleh orang tua atau wali dengan akun Google miliknya, dan mencantumkan data anak sebagai peserta.',
    },
  ];
  res.render('faq', {
    faqs,
    seo: seo.page(
      '/faq',
      'Tanya Jawab Pendaftaran Kompetisi Renang - Neun Swimming',
      'Jawaban atas pertanyaan umum: cara daftar, biaya, batas waktu pembayaran 1x24 jam, dan bukti pendaftaran.',
      [seo.faqPage(faqs), seo.breadcrumb('Tanya Jawab', '/faq')]
    ),
  });
});

// ---------- robots.txt & sitemap.xml (mengikuti SITE_BASE_URL) ----------

const PUBLIC_PATHS = ['/', '/program', '/faq'];

publicRouter.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /akun',
      'Disallow: /daftar',
      'Disallow: /pembayaran/',
      'Disallow: /bukti/',
      'Disallow: /masuk',
      'Disallow: /auth/',
      '',
      `Sitemap: ${config.baseUrl}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

publicRouter.get('/sitemap.xml', (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PUBLIC_PATHS.map(
    (p) =>
      `  <url><loc>${config.baseUrl}${p}</loc><lastmod>${today}</lastmod>` +
      `<changefreq>${p === '/' ? 'weekly' : 'monthly'}</changefreq><priority>${p === '/' ? '1.0' : '0.7'}</priority></url>`
  );
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
});
