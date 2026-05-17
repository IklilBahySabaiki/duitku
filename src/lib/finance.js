export function localISODate(date = new Date()) {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKey(date = new Date()) {
  return localISODate(date).slice(0, 7);
}

export function addDays(days) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return localISODate(value);
}

export function addMonths(baseDate, amount) {
  const value = new Date(`${baseDate}-01T00:00:00`);
  value.setMonth(value.getMonth() + amount);
  return monthKey(value);
}

export function formatCurrency(value, currency = "IDR") {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function formatDate(date) {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export function formatMonth(key) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${key}-01T00:00:00`));
}

export function daysUntil(date) {
  if (!date) return 0;
  const today = new Date(`${localISODate()}T00:00:00`);
  const target = new Date(`${date}T00:00:00`);
  return Math.ceil((target - today) / 86400000);
}

export function percent(value, target) {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((Number(value || 0) / Number(target)) * 100)));
}

export function uid(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function sumBy(items, predicate, selector = (item) => item.amount) {
  return items.reduce((total, item) => (predicate(item) ? total + Number(selector(item) || 0) : total), 0);
}

export function monthDates(key) {
  const start = new Date(`${key}-01T00:00:00`);
  const firstWeekday = (start.getDay() + 6) % 7;
  const cursor = new Date(start);
  cursor.setDate(cursor.getDate() - firstWeekday);
  return Array.from({ length: 42 }, (_, index) => {
    const value = new Date(cursor);
    value.setDate(cursor.getDate() + index);
    return {
      date: localISODate(value),
      inMonth: monthKey(value) === key,
      day: value.getDate(),
    };
  });
}

export const categoryPalette = {
  Makan: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200",
  Transport: "bg-sky-100 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200",
  Kos: "bg-violet-100 text-violet-900 dark:bg-violet-400/15 dark:text-violet-200",
  Kuliah: "bg-blue-100 text-blue-900 dark:bg-blue-400/15 dark:text-blue-200",
  Hiburan: "bg-rose-100 text-rose-900 dark:bg-rose-400/15 dark:text-rose-200",
  Freelance: "bg-emerald-100 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200",
  Beasiswa: "bg-teal-100 text-teal-900 dark:bg-teal-400/15 dark:text-teal-200",
  Lainnya: "bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-200",
};
