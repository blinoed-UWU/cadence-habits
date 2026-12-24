import type { WeekdayIndex } from '../types/habit';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const MONTHS_GENITIVE_RU = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_SHORT_RU = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

const WEEKDAYS_FULL_RU = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
];

const WEEKDAYS_SHORT_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export const MONDAY_FIRST_DAYS: { value: WeekdayIndex; short: string; label: string }[] = [
  { value: 1, short: 'Пн', label: 'Понедельник' },
  { value: 2, short: 'Вт', label: 'Вторник' },
  { value: 3, short: 'Ср', label: 'Среда' },
  { value: 4, short: 'Чт', label: 'Четверг' },
  { value: 5, short: 'Пт', label: 'Пятница' },
  { value: 6, short: 'Сб', label: 'Суббота' },
  { value: 0, short: 'Вс', label: 'Воскресенье' },
];

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const date = parseISODate(value);
  return formatISODate(date) === value;
}

/** Local-timezone-safe YYYY-MM-DD formatter (never uses UTC toISOString). */
export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

export function addDays(iso: string, delta: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + delta);
  return formatISODate(date);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const ms = b.getTime() - a.getTime();
  return Math.round(ms / 86_400_000);
}

export function getWeekdayIndex(iso: string): WeekdayIndex {
  return parseISODate(iso).getDay() as WeekdayIndex;
}

/** Returns 7 ISO dates starting on Monday for the week containing `iso`. */
export function getWeekDaysMondayStart(iso: string): string[] {
  const weekday = getWeekdayIndex(iso); // 0=Sun..6=Sat
  const offsetToMonday = weekday === 0 ? -6 : 1 - weekday;
  const monday = addDays(iso, offsetToMonday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function getLastNDays(endIso: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endIso, -(count - 1 - i)));
}

export function formatHeaderDateRu(iso: string): string {
  const date = parseISODate(iso);
  const weekday = WEEKDAYS_FULL_RU[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_GENITIVE_RU[date.getMonth()];
  return `${weekday}, ${day} ${month}`;
}

export function formatShortDayRu(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getDate()} ${MONTHS_SHORT_RU[date.getMonth()]}`;
}

export function formatWeekdayShortRu(iso: string): string {
  return WEEKDAYS_SHORT_RU[getWeekdayIndex(iso)];
}

export function formatMonthShortRu(iso: string): string {
  const date = parseISODate(iso);
  return MONTHS_SHORT_RU[date.getMonth()];
}

export function formatScheduleLabelRu(days: WeekdayIndex[]): string {
  const unique = Array.from(new Set(days)).sort((a, b) => a - b);
  if (unique.length === 7) return 'Каждый день';
  if (
    unique.length === 5 &&
    unique[0] === 1 &&
    unique[1] === 2 &&
    unique[2] === 3 &&
    unique[3] === 4 &&
    unique[4] === 5
  ) {
    return 'По будням';
  }
  if (unique.length === 2 && unique[0] === 0 && unique[1] === 6) {
    return 'По выходным';
  }
  if (unique.length === 0) return 'Не задано';
  const ordered = MONDAY_FIRST_DAYS.filter((d) => unique.includes(d.value));
  return ordered.map((d) => d.short).join(', ');
}

export function pluralizeRu(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function formatStreakRu(days: number): string {
  return `${days} ${pluralizeRu(days, 'день', 'дня', 'дней')}`;
}
