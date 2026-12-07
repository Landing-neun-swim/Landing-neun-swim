import { config } from './config.js';

export class BackendError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Semua komunikasi ke backend terjadi di sisi server; token tidak pernah ada di JavaScript browser. */
async function call(method, path, { token, body, binary = false } = {}) {
  let res;
  try {
    res = await fetch(`${config.backendUrl}${path}`, {
      method,
      headers: {
        Accept: binary ? 'application/pdf' : 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new BackendError(503, 'Server pendaftaran sedang tidak dapat dihubungi. Coba lagi sebentar lagi.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new BackendError(res.status, data.message || 'Terjadi kesalahan. Silakan coba lagi.', data.fieldErrors || {});
  }
  return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
}

export const backend = {
  info: () => call('GET', '/api/public/info'),
  login: (credential) => call('POST', '/api/auth/google', { body: { credential } }),
  loginPassword: (email, password) => call('POST', '/api/auth/login', { body: { email, password } }),
  loginPassword: (email, password) => call('POST', '/api/auth/login', { body: { email, password } }),
  create: (token, form) => call('POST', '/api/registrations', { token, body: form }),
  mine: (token) => call('GET', '/api/registrations/mine', { token }),
  get: (token, id) => call('GET', `/api/registrations/${id}`, { token }),
  pay: (token, id) => call('POST', `/api/registrations/${id}/pay`, { token }),
  sync: (token, id) => call('POST', `/api/registrations/${id}/sync`, { token }),
  receipt: (token, id) => call('GET', `/api/registrations/${id}/receipt`, { token, binary: true }),
};

// ---------- info publik dengan cache singkat + cadangan ----------
// Halaman statis harus tetap tampil (penting untuk SEO) walau backend sedang tidak bisa dihubungi.

const TTL_MS = 5 * 60 * 1000;
let cached = null;

const FALLBACK = () => ({
  registrationFee: config.defaultFee,
  paymentWindowHours: 24,
  midtransClientKey: '',
  snapScriptUrl: '',
  programs: [
    { value: 'KIDS', label: 'Anak (6-12 tahun)' },
    { value: 'TEENS', label: 'Remaja (13-17 tahun)' },
    { value: 'ADULT', label: 'Dewasa (18 tahun ke atas)' },
    { value: 'PRIVATE', label: 'Kelas Privat' },
  ],
  levels: [
    { value: 'BEGINNER', label: 'Pemula (belum bisa berenang)' },
    { value: 'INTERMEDIATE', label: 'Menengah (bisa berenang dasar)' },
    { value: 'ADVANCED', label: 'Mahir (menyempurnakan teknik)' },
  ],
  genders: [
    { value: 'MALE', label: 'Laki-laki' },
    { value: 'FEMALE', label: 'Perempuan' },
  ],
});

export async function getInfo() {
  const now = Date.now();
  if (cached && now - cached.at < TTL_MS) return cached.info;
  try {
    const info = await backend.info();
    cached = { info, at: now };
    return info;
  } catch (e) {
    console.warn('Info publik dari backend tidak tersedia:', e.message);
    return cached ? cached.info : FALLBACK();
  }
}
