import { describe, expect, it } from 'vitest';
import {
  canGoNextMonth,
  canGoPrevMonth,
  clampYearMonth,
  diffDateKeys,
  shiftYearMonth,
} from './date';
import {
  buildMonthCalendar,
  getMonthSummary,
  getNextTurnStartDate,
  getPillInfoForDate,
} from './schedule';

describe('date utilities', () => {
  it('computes calendar day differences cleanly across leap years', () => {
    expect(diffDateKeys('2024-03-01', '2024-02-28')).toBe(2);
    expect(diffDateKeys('2025-03-01', '2025-02-28')).toBe(1);
    expect(diffDateKeys('2026-01-01', '2026-01-01')).toBe(0);
    expect(diffDateKeys('2025-12-31', '2026-01-01')).toBe(-1);
  });

  it('clamps year-month navigation strictly to 2000-01 through 2100-12', () => {
    expect(clampYearMonth({ year: 1999, month: 12 })).toEqual({ year: 2000, month: 1 });
    expect(clampYearMonth({ year: 2101, month: 1 })).toEqual({ year: 2100, month: 12 });
    expect(shiftYearMonth({ year: 2000, month: 1 }, -1)).toEqual({
      year: 2000,
      month: 1,
    });
    expect(shiftYearMonth({ year: 2100, month: 12 }, 1)).toEqual({
      year: 2100,
      month: 12,
    });
    expect(canGoPrevMonth({ year: 2000, month: 1 })).toBe(false);
    expect(canGoNextMonth({ year: 2100, month: 12 })).toBe(false);
  });
});

describe('pill schedule calculation', () => {
  const defaultSettings = {
    totalPills: 28,
    placeboCount: 4,
    startDate: '2026-12-01',
  };

  it('returns null before start date', () => {
    expect(getPillInfoForDate('2026-11-30', defaultSettings)).toBeNull();
  });

  it('maps 28 pills with last 4 placebo correctly and starts next turn the day after', () => {
    const day1 = getPillInfoForDate('2026-12-01', defaultSettings);
    expect(day1).toMatchObject({
      turn: 1,
      pillNumber: 1,
      phase: 'active',
      phaseDay: 1,
      phaseTotal: 24,
      isTurnStart: true,
      isPlaceboStart: false,
    });

    const day24 = getPillInfoForDate('2026-12-24', defaultSettings);
    expect(day24).toMatchObject({
      turn: 1,
      pillNumber: 24,
      phase: 'active',
      phaseDay: 24,
      isTurnEnd: false,
    });

    const day25 = getPillInfoForDate('2026-12-25', defaultSettings);
    expect(day25).toMatchObject({
      turn: 1,
      pillNumber: 25,
      phase: 'placebo',
      phaseDay: 1,
      phaseTotal: 4,
      isPlaceboStart: true,
    });

    const day28 = getPillInfoForDate('2026-12-28', defaultSettings);
    expect(day28).toMatchObject({
      turn: 1,
      pillNumber: 28,
      phase: 'placebo',
      phaseDay: 4,
      isTurnEnd: true,
    });

    const nextTurnDay1 = getPillInfoForDate('2026-12-29', defaultSettings);
    expect(nextTurnDay1).toMatchObject({
      turn: 2,
      pillNumber: 1,
      phase: 'active',
      phaseDay: 1,
      isTurnStart: true,
    });

    expect(getNextTurnStartDate('2026-12-28', defaultSettings)).toBe('2026-12-29');
  });

  it('handles zero placebo pills and custom cycles', () => {
    const continuous = {
      totalPills: 21,
      placeboCount: 0,
      startDate: '2026-12-01',
    };
    expect(getPillInfoForDate('2026-12-21', continuous)).toMatchObject({
      turn: 1,
      pillNumber: 21,
      phase: 'active',
      isTurnEnd: true,
      isPlaceboStart: false,
    });
    expect(getPillInfoForDate('2026-12-22', continuous)).toMatchObject({
      turn: 2,
      pillNumber: 1,
      phase: 'active',
      isTurnStart: true,
    });
  });

  it('handles all placebo pills safely', () => {
    const allPlacebo = {
      totalPills: 7,
      placeboCount: 7,
      startDate: '2026-12-01',
    };
    expect(getPillInfoForDate('2026-12-01', allPlacebo)).toMatchObject({
      turn: 1,
      pillNumber: 1,
      phase: 'placebo',
      phaseDay: 1,
      phaseTotal: 7,
      isPlaceboStart: true,
    });
  });

  it('builds month calendar and summary accurately including year boundaries', () => {
    const cells = buildMonthCalendar(
      { year: 2026, month: 12 },
      defaultSettings,
      '2026-12-22',
    );
    expect(cells.length % 7).toBe(0);
    expect(cells.find((c) => c.dateKey === '2026-12-22')?.isToday).toBe(true);

    const summary = getMonthSummary({ year: 2026, month: 12 }, defaultSettings);
    expect(summary).toEqual({
      activeDays: 27, // Dec 1-24 (24) + Dec 29-31 (3)
      placeboDays: 4, // Dec 25-28
      turnStarts: 2, // Dec 1, Dec 29
    });

    // Boundary check at 2000-01 and 2100-12
    const firstMonth = buildMonthCalendar({ year: 2000, month: 1 }, defaultSettings);
    expect(firstMonth.length % 7).toBe(0);
    const lastMonth = buildMonthCalendar({ year: 2100, month: 12 }, defaultSettings);
    expect(lastMonth.length % 7).toBe(0);
  });
});
