const ZONE = 'Asia/Jakarta';
const ID = 'id-ID';

export const money = (n) => `Rp${Number(n).toLocaleString(ID)}`;

export function dateTime(value) {
  if (!value) return '-';
  const p = Object.fromEntries(
    new Intl.DateTimeFormat(ID, {
      timeZone: ZONE, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(new Date(value))
      .map((x) => [x.type, x.value])
  );
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} WIB`;
}

/** 'YYYY-MM-DD' -> '20 April 2015' (tanpa konversi zona waktu). */
export function dateOnly(value) {
  if (!value) return '-';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(ID, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export const todayJakarta = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());

/** Menambahkan properti tampilan pada objek pendaftaran dari backend. */
export function decorate(r) {
  return {
    ...r,
    paid: r.status === 'PAID',
    pending: r.status === 'PENDING_PAYMENT',
    feeText: money(r.feeAmount),
    createdText: dateTime(r.createdAt),
    deadlineText: dateTime(r.paymentDeadline),
    paidText: dateTime(r.paidAt),
    birthDateText: dateOnly(r.birthDate),
    deadlineMillis: r.paymentDeadline ? new Date(r.paymentDeadline).getTime() : 0,
  };
}
