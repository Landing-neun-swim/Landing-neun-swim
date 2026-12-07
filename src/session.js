export const COOKIE = 'NEUN_TOKEN';

/**
 * Data tampilan pengguna dari payload JWT (hanya untuk menampilkan nama di header).
 * Tanda tangan TIDAK diverifikasi di sini; setiap aksi yang dilindungi diverifikasi oleh backend.
 */
export function sessionFromToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!p.exp || p.exp * 1000 <= Date.now()) return null;
    const name = p.name || '';
    return {
      name,
      email: p.email || '',
      role: p.role || 'USER',
      firstName: name ? name.split(' ')[0] : p.email || '',
    };
  } catch {
    return null;
  }
}

/** Hanya mengizinkan path relatif di situs ini (mencegah open redirect). */
export function safeNext(next) {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\') || /[\u0000-\u001f]/.test(next)) {
    return '/akun';
  }
  return next;
}
