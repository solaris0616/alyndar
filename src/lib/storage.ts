import {
  DEFAULT_PLACEBO_COUNT,
  DEFAULT_TOTAL_PILLS,
  type PillSettings,
} from '../types/pill';
import { getTodayDateKey, parseDateKey } from './date';
import { clampPillCounts } from './schedule';

const STORAGE_KEY = 'alyndar:settings:v1';

export function getDefaultSettings(todayKey: string = getTodayDateKey()): PillSettings {
  return {
    totalPills: DEFAULT_TOTAL_PILLS,
    placeboCount: DEFAULT_PLACEBO_COUNT,
    startDate: todayKey,
  };
}

export function loadSettings(): PillSettings {
  const fallback = getDefaultSettings();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const record = parsed as Partial<Record<keyof PillSettings, unknown>>;
    const rawTotal =
      typeof record.totalPills === 'number'
        ? record.totalPills
        : DEFAULT_TOTAL_PILLS;
    const rawPlacebo =
      typeof record.placeboCount === 'number'
        ? record.placeboCount
        : DEFAULT_PLACEBO_COUNT;
    const { totalPills, placeboCount } = clampPillCounts(rawTotal, rawPlacebo);

    const startDate =
      typeof record.startDate === 'string' && parseDateKey(record.startDate)
        ? record.startDate
        : fallback.startDate;

    return { totalPills, placeboCount, startDate };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: PillSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-browsing errors silently.
  }
}

export function resetStoredSettings(): PillSettings {
  const defaults = getDefaultSettings();
  saveSettings(defaults);
  return defaults;
}
