import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayDateKey } from './date';
import {
  getDefaultSettings,
  loadSettings,
  resetStoredSettings,
  saveSettings,
} from './storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storage persistence', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: mockStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow !== undefined) {
      globalThis.window = originalWindow;
    }
  });

  it('returns default 28 pills / 4 placebo when storage is empty', () => {
    expect(loadSettings()).toEqual({
      totalPills: 28,
      placeboCount: 4,
      startDate: getTodayDateKey(),
    });
  });

  it('saves and loads valid settings', () => {
    const custom = {
      totalPills: 21,
      placeboCount: 0,
      startDate: '2026-10-05',
    };
    saveSettings(custom);
    expect(loadSettings()).toEqual(custom);
  });

  it('sanitizes invalid or out-of-range stored values safely', () => {
    window.localStorage.setItem(
      'alyndar:settings:v1',
      JSON.stringify({
        totalPills: 10,
        placeboCount: 99,
        startDate: '2026-02-30',
      }),
    );

    expect(loadSettings()).toEqual({
      totalPills: 10,
      placeboCount: 10,
      startDate: getTodayDateKey(),
    });
  });

  it('falls back to defaults on corrupted JSON', () => {
    window.localStorage.setItem('alyndar:settings:v1', '{broken-json');
    expect(loadSettings()).toEqual(getDefaultSettings());
  });

  it('resets stored settings back to defaults', () => {
    saveSettings({
      totalPills: 35,
      placeboCount: 7,
      startDate: '2026-01-01',
    });

    const reset = resetStoredSettings();
    expect(reset).toEqual(getDefaultSettings());
    expect(loadSettings()).toEqual(getDefaultSettings());
  });

  it('ignores localStorage errors gracefully when saving', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
    });

    expect(() =>
      saveSettings({ totalPills: 28, placeboCount: 4, startDate: '2026-12-01' }),
    ).not.toThrow();
  });
});
