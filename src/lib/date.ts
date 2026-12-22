import { MAX_YEAR, MIN_YEAR, type YearMonth } from '../types/pill';

const MS_PER_DAY = 86_400_000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): DateParts | null {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function toUtcDaySerial(parts: DateParts): number {
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY);
}

export function diffDateKeys(targetKey: string, baseKey: string): number | null {
  const target = parseDateKey(targetKey);
  const base = parseDateKey(baseKey);
  if (!target || !base) return null;
  return toUtcDaySerial(target) - toUtcDaySerial(base);
}

export function getTodayDateKey(now: Date = new Date()): string {
  return formatDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getCurrentYearMonth(now: Date = new Date()): YearMonth {
  return clampYearMonth({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
}

export function clampYearMonth(ym: YearMonth): YearMonth {
  if (ym.year < MIN_YEAR) {
    return { year: MIN_YEAR, month: 1 };
  }
  if (ym.year > MAX_YEAR) {
    return { year: MAX_YEAR, month: 12 };
  }
  return {
    year: ym.year,
    month: Math.min(12, Math.max(1, ym.month)),
  };
}

export function shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth {
  const total = ym.year * 12 + (ym.month - 1) + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth = (total % 12) + 1;
  return clampYearMonth({ year: nextYear, month: nextMonth });
}

export function isSameYearMonth(a: YearMonth, b: YearMonth): boolean {
  return a.year === b.year && a.month === b.month;
}

export function canGoPrevMonth(ym: YearMonth): boolean {
  return ym.year > MIN_YEAR || ym.month > 1;
}

export function canGoNextMonth(ym: YearMonth): boolean {
  return ym.year < MAX_YEAR || ym.month < 12;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getDayOfWeek(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function formatJapaneseDate(dateKey: string): string {
  const parts = parseDateKey(dateKey);
  if (!parts) return '';
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  const dow = weekdays[getDayOfWeek(parts.year, parts.month, parts.day)];
  return `${parts.year}年${parts.month}月${parts.day}日（${dow}）`;
}

export function formatShortJapaneseDate(dateKey: string): string {
  const parts = parseDateKey(dateKey);
  if (!parts) return '';
  return `${parts.month}/${parts.day}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string | null {
  const parts = parseDateKey(dateKey);
  if (!parts) return null;
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays));
  return formatDateKey(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  );
}
