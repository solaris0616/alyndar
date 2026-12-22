import { describe, expect, it } from 'vitest';
import {
  addDaysToDateKey,
  canGoNextMonth,
  canGoPrevMonth,
  clampYearMonth,
  diffDateKeys,
  formatDateKey,
  formatJapaneseDate,
  formatShortJapaneseDate,
  getCurrentYearMonth,
  getDayOfWeek,
  getDaysInMonth,
  getTodayDateKey,
  isSameYearMonth,
  pad2,
  parseDateKey,
  shiftYearMonth,
} from './date';

describe('date formatting and parsing', () => {
  it('pads single digits and formats date keys', () => {
    expect(pad2(1)).toBe('01');
    expect(pad2(12)).toBe('12');
    expect(formatDateKey(2026, 3, 7)).toBe('2026-03-07');
  });

  it('validates real calendar dates strictly', () => {
    expect(parseDateKey('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseDateKey('2025-02-29')).toBeNull();
    expect(parseDateKey('2026-13-01')).toBeNull();
    expect(parseDateKey('2026-00-10')).toBeNull();
    expect(parseDateKey('2026-04-31')).toBeNull();
    expect(parseDateKey('invalid')).toBeNull();
  });

  it('formats Japanese labels accurately', () => {
    expect(formatJapaneseDate('2026-12-22')).toBe('2026年12月22日（火）');
    expect(formatJapaneseDate('invalid')).toBe('');
    expect(formatShortJapaneseDate('2026-01-05')).toBe('1/5');
    expect(formatShortJapaneseDate('invalid')).toBe('');
  });

  it('returns today key and current month from provided Date instance', () => {
    const sample = new Date(2026, 11, 22, 23, 30, 0);
    expect(getTodayDateKey(sample)).toBe('2026-12-22');
    expect(getCurrentYearMonth(sample)).toEqual({ year: 2026, month: 12 });
  });
});

describe('date arithmetic and bounds', () => {
  it('calculates day counts, weekdays, and date shifts', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDayOfWeek(2026, 12, 22)).toBe(2); // Tuesday
    expect(addDaysToDateKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDateKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDaysToDateKey('invalid', 1)).toBeNull();
    expect(diffDateKeys('2026-01-10', 'invalid')).toBeNull();
  });

  it('clamps and compares year-month values within 2000-01 to 2100-12', () => {
    expect(clampYearMonth({ year: 1999, month: 6 })).toEqual({ year: 2000, month: 1 });
    expect(clampYearMonth({ year: 2105, month: 1 })).toEqual({ year: 2100, month: 12 });
    expect(clampYearMonth({ year: 2026, month: 0 })).toEqual({ year: 2026, month: 1 });
    expect(clampYearMonth({ year: 2026, month: 13 })).toEqual({ year: 2026, month: 12 });
    expect(shiftYearMonth({ year: 2026, month: 12 }, 1)).toEqual({
      year: 2027,
      month: 1,
    });
    expect(shiftYearMonth({ year: 2027, month: 1 }, -1)).toEqual({
      year: 2026,
      month: 12,
    });
    expect(isSameYearMonth({ year: 2026, month: 12 }, { year: 2026, month: 12 })).toBe(
      true,
    );
    expect(isSameYearMonth({ year: 2026, month: 11 }, { year: 2026, month: 12 })).toBe(
      false,
    );
    expect(canGoPrevMonth({ year: 2000, month: 1 })).toBe(false);
    expect(canGoPrevMonth({ year: 2000, month: 2 })).toBe(true);
    expect(canGoNextMonth({ year: 2100, month: 12 })).toBe(false);
    expect(canGoNextMonth({ year: 2100, month: 11 })).toBe(true);
  });
});
