import dotenv from 'dotenv';

// Muat .env dari folder modul, lalu dari root proyek (nilai yang sudah ada tidak ditimpa).
dotenv.config({ path: ['.env', '../.env'], quiet: true });

const env = process.env;

export const config = {
  port: Number(env.LANDING_PORT) || 8081,
  backendUrl: (env.BACKEND_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  // URL publik situs (canonical, sitemap, Open Graph). Tanpa garis miring di akhir.
  baseUrl: (env.SITE_BASE_URL || 'http://localhost:8081').trim().replace(/\/+$/, ''),
  siteName: 'Neun Swimming',
  googleClientId: env.GOOGLE_CLIENT_ID || '',
  cookieSecure: env.COOKIE_SECURE === 'true',
  // Dipakai hanya bila backend tidak dapat dihubungi saat menampilkan halaman statis.
  defaultFee: Number(env.REGISTRATION_FEE) || 150000,
  contact: {
    email: env.CONTACT_EMAIL || '',
    phone: env.CONTACT_PHONE || '',
    address: env.CONTACT_ADDRESS || '',
    city: env.CONTACT_CITY || '',
  },
};
