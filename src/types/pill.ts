export interface PillSettings {
  totalPills: number;
  placeboCount: number;
  /** Local calendar date string in YYYY-MM-DD format */
  startDate: string;
}

export interface YearMonth {
  year: number;
  month: number; // 1-12
}

export type PillPhase = 'active' | 'placebo';

export interface PillDayInfo {
  dateKey: string;
  /** 1-based turn (sheet) index starting from startDate */
  turn: number;
  /** 1-based pill number within the current turn */
  pillNumber: number;
  totalPills: number;
  activeCount: number;
  placeboCount: number;
  phase: PillPhase;
  /** 1-based day index within the current phase (active or placebo) */
  phaseDay: number;
  phaseTotal: number;
  isTurnStart: boolean;
  isTurnEnd: boolean;
  isPlaceboStart: boolean;
}

export interface CalendarCell {
  dateKey: string;
  year: number;
  month: number;
  day: number;
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  inCurrentMonth: boolean;
  isToday: boolean;
  pill: PillDayInfo | null;
}

export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;
export const MIN_TOTAL_PILLS = 1;
export const MAX_TOTAL_PILLS = 365;
export const DEFAULT_TOTAL_PILLS = 28;
export const DEFAULT_PLACEBO_COUNT = 4;
