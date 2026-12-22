import {
  MAX_TOTAL_PILLS,
  MIN_TOTAL_PILLS,
  type CalendarCell,
  type PillDayInfo,
  type PillSettings,
  type YearMonth,
} from '../types/pill';
import {
  addDaysToDateKey,
  diffDateKeys,
  formatDateKey,
  getDayOfWeek,
  getDaysInMonth,
  getTodayDateKey,
  shiftYearMonth,
} from './date';

export function clampPillCounts(totalPills: number, placeboCount: number): {
  totalPills: number;
  placeboCount: number;
} {
  const safeTotal = Number.isFinite(totalPills)
    ? Math.min(MAX_TOTAL_PILLS, Math.max(MIN_TOTAL_PILLS, Math.round(totalPills)))
    : 28;
  const safePlacebo = Number.isFinite(placeboCount)
    ? Math.min(safeTotal, Math.max(0, Math.round(placeboCount)))
    : Math.min(4, safeTotal);
  return { totalPills: safeTotal, placeboCount: safePlacebo };
}

export function getPillInfoForDate(
  dateKey: string,
  settings: PillSettings,
): PillDayInfo | null {
  const diffDays = diffDateKeys(dateKey, settings.startDate);
  if (diffDays === null || diffDays < 0) return null;

  const { totalPills, placeboCount } = clampPillCounts(
    settings.totalPills,
    settings.placeboCount,
  );
  const activeCount = totalPills - placeboCount;

  const turn = Math.floor(diffDays / totalPills) + 1;
  const pillNumber = (diffDays % totalPills) + 1;
  const isPlacebo = pillNumber > activeCount;

  return {
    dateKey,
    turn,
    pillNumber,
    totalPills,
    activeCount,
    placeboCount,
    phase: isPlacebo ? 'placebo' : 'active',
    phaseDay: isPlacebo ? pillNumber - activeCount : pillNumber,
    phaseTotal: isPlacebo ? placeboCount : activeCount,
    isTurnStart: pillNumber === 1,
    isTurnEnd: pillNumber === totalPills,
    isPlaceboStart: placeboCount > 0 && pillNumber === activeCount + 1,
  };
}

export function getNextTurnStartDate(
  dateKey: string,
  settings: PillSettings,
): string | null {
  const info = getPillInfoForDate(dateKey, settings);
  if (!info) return settings.startDate || null;
  const remainingDays = info.totalPills - info.pillNumber + 1;
  return addDaysToDateKey(dateKey, remainingDays);
}

/**
 * Builds a Sunday-start calendar matrix for the given year & month.
 * Uses only the number of week rows needed (4, 5, or 6) so the layout stays compact.
 */
export function buildMonthCalendar(
  ym: YearMonth,
  settings: PillSettings,
  todayKey: string = getTodayDateKey(),
): CalendarCell[] {
  const daysInMonth = getDaysInMonth(ym.year, ym.month);
  const firstDow = getDayOfWeek(ym.year, ym.month, 1);
  const totalSlots = Math.ceil((firstDow + daysInMonth) / 7) * 7;

  const prevYm = shiftYearMonth(ym, -1);
  const daysInPrevMonth = getDaysInMonth(prevYm.year, prevYm.month);
  const nextYm = shiftYearMonth(ym, 1);

  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalSlots; i++) {
    let year: number;
    let month: number;
    let day: number;
    let inCurrentMonth: boolean;

    if (i < firstDow) {
      // Leading days from previous month (handle clamping at 2000-01)
      const rawDate = addDaysToDateKey(
        formatDateKey(ym.year, ym.month, 1),
        i - firstDow,
      );
      if (rawDate) {
        const [y, m, d] = rawDate.split('-').map(Number);
        year = y;
        month = m;
        day = d;
      } else {
        year = prevYm.year;
        month = prevYm.month;
        day = daysInPrevMonth - firstDow + i + 1;
      }
      inCurrentMonth = false;
    } else if (i >= firstDow + daysInMonth) {
      // Trailing days from next month (handle clamping at 2100-12)
      const offset = i - (firstDow + daysInMonth) + 1;
      const rawDate = addDaysToDateKey(
        formatDateKey(ym.year, ym.month, daysInMonth),
        offset,
      );
      if (rawDate) {
        const [y, m, d] = rawDate.split('-').map(Number);
        year = y;
        month = m;
        day = d;
      } else {
        year = nextYm.year;
        month = nextYm.month;
        day = offset;
      }
      inCurrentMonth = false;
    } else {
      year = ym.year;
      month = ym.month;
      day = i - firstDow + 1;
      inCurrentMonth = true;
    }

    const dateKey = formatDateKey(year, month, day);
    cells.push({
      dateKey,
      year,
      month,
      day,
      dayOfWeek: i % 7,
      inCurrentMonth,
      isToday: dateKey === todayKey,
      pill: getPillInfoForDate(dateKey, settings),
    });
  }

  return cells;
}

export function getMonthSummary(
  ym: YearMonth,
  settings: PillSettings,
): { activeDays: number; placeboDays: number; turnStarts: number } {
  const days = getDaysInMonth(ym.year, ym.month);
  let activeDays = 0;
  let placeboDays = 0;
  let turnStarts = 0;

  for (let d = 1; d <= days; d++) {
    const info = getPillInfoForDate(formatDateKey(ym.year, ym.month, d), settings);
    if (!info) continue;
    if (info.phase === 'active') activeDays += 1;
    else placeboDays += 1;
    if (info.isTurnStart) turnStarts += 1;
  }

  return { activeDays, placeboDays, turnStarts };
}
