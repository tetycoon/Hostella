import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('en-IN');

export const formatMoney = (v: number | null | undefined) => (v == null ? '—' : inr.format(v));
export const formatNumber = (v: number | null | undefined) => (v == null ? '—' : num.format(v));
export const formatPercent = (v: number | null | undefined, digits = 0) => (v == null ? '—' : `${(v * 100).toFixed(digits)}%`);

/** Compact INR, e.g. ₹1.2L, ₹3.4Cr */
export function formatMoneyCompact(v: number | null | undefined): string {
  if (v == null) return '—';
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)}Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (Math.abs(v) >= 1e3) return `₹${(v / 1e3).toFixed(1)}k`;
  return inr.format(v);
}

function toDate(v: string | Date): Date | null {
  const d = typeof v === 'string' ? parseISO(v) : v;
  return isValid(d) ? d : null;
}

export const formatDate = (v?: string | Date | null) => {
  if (!v) return '—';
  const d = toDate(v);
  return d ? format(d, 'd MMM yyyy') : '—';
};
export const formatDateTime = (v?: string | Date | null) => {
  if (!v) return '—';
  const d = toDate(v);
  return d ? format(d, 'd MMM yyyy, h:mm a') : '—';
};
export const formatRelative = (v?: string | null) => {
  if (!v) return '—';
  const d = toDate(v);
  return d ? `${formatDistanceToNowStrict(d)} ago` : '—';
};
export const formatMonth = (yyyyMm: string) => {
  const d = toDate(`${yyyyMm}-01`);
  return d ? format(d, 'MMM yy') : yyyyMm;
};

/** yyyy-MM-dd for <input type="date"> */
export const toInputDate = (d: Date) => format(d, 'yyyy-MM-dd');

export const humanize = (s: string) => s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
