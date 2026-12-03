import type { Language } from '@/types/domain';

export const nf = (value: number, digits = 0) =>
  Number.isFinite(value)
    ? value.toLocaleString('en-PH', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : '—';

export const pf = (value: number, digits = 0) => `${nf(value, digits)}%`;

export const fixed = (value: number, digits = 1) =>
  Number.isFinite(value) ? value.toFixed(digits) : '—';

export const signed = (value: number, digits = 1) =>
  `${value > 0 ? '+' : ''}${fixed(value, digits)}`;

export const monthName = (month: string, language: Language = 'en') => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(language === 'tl' ? 'fil-PH' : 'en-PH', {
    month: 'long',
    year: 'numeric',
  });
};

export const monthShort = (month: string, language: Language = 'en') => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(language === 'tl' ? 'fil-PH' : 'en-PH', {
    month: 'short',
    year: 'numeric',
  });
};

export const dateTime = (iso: string, language: Language = 'en') =>
  new Date(iso).toLocaleString(language === 'tl' ? 'fil-PH' : 'en-PH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const dateShort = (iso: string, language: Language = 'en') =>
  new Date(iso).toLocaleDateString(language === 'tl' ? 'fil-PH' : 'en-PH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const dateInput = (iso: string) => new Date(iso).toISOString().slice(0, 10);

export function relativeTime(iso: string, language: Language = 'en'): string {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(delta / 60000);
  const formatter = new Intl.RelativeTimeFormat(language === 'tl' ? 'fil' : 'en', {
    numeric: 'auto',
  });
  if (Math.abs(minutes) < 60) return formatter.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(-days, 'day');
  const months = Math.round(days / 30);
  return formatter.format(-months, 'month');
}

export const severityKey = (klass: string) => klass.toLowerCase();

export const initials = (name: string) =>
  name
    .replace(/^(Engr\.|Dr\.|Atty\.|Forester)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export const titleCase = (value: string) =>
  value.replace(/\b([a-z])/g, (m) => m.toUpperCase());

export const csvEscape = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function downloadCsv(filename: string, columns: string[], rows: unknown[][]) {
  const content = [columns.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join(
    '\n'
  );
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const parseMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1);
};

export const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
