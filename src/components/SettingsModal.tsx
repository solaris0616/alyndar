import { useEffect, useState } from 'react';
import { Calendar, Check, Minus, Plus, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_PLACEBO_COUNT,
  DEFAULT_TOTAL_PILLS,
  MAX_TOTAL_PILLS,
  MAX_YEAR,
  MIN_TOTAL_PILLS,
  MIN_YEAR,
  type PillSettings,
} from '../types/pill';

interface SettingsModalProps {
  isOpen: boolean;
  settings: PillSettings;
  todayKey: string;
  onChange: (next: PillSettings) => void;
  onReset: () => void;
  onJumpToStartDate: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  todayKey,
  onChange,
  onReset,
  onJumpToStartDate,
  onClose,
}: SettingsModalProps) {
  const [totalDraft, setTotalDraft] = useState(String(settings.totalPills));
  const [placeboDraft, setPlaceboDraft] = useState(String(settings.placeboCount));
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTotalDraft(String(settings.totalPills));
  }, [settings.totalPills]);

  useEffect(() => {
    setPlaceboDraft(String(settings.placeboCount));
  }, [settings.placeboCount]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(false), 1800);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeCount = Math.max(0, settings.totalPills - settings.placeboCount);

  const commitChange = (next: PillSettings) => {
    onChange(next);
    setSavedNotice(true);
  };

  const updateTotalPills = (rawValue: number) => {
    const nextTotal = Math.min(
      MAX_TOTAL_PILLS,
      Math.max(MIN_TOTAL_PILLS, Math.round(rawValue)),
    );
    const nextPlacebo = Math.min(settings.placeboCount, nextTotal);
    commitChange({
      ...settings,
      totalPills: nextTotal,
      placeboCount: nextPlacebo,
    });
  };

  const updatePlaceboCount = (rawValue: number) => {
    const nextPlacebo = Math.min(
      settings.totalPills,
      Math.max(0, Math.round(rawValue)),
    );
    commitChange({
      ...settings,
      placeboCount: nextPlacebo,
    });
  };

  const handleTotalInputChange = (value: string) => {
    setTotalDraft(value);
    if (value.trim() === '') return;
    const num = Number(value);
    if (Number.isFinite(num) && num >= MIN_TOTAL_PILLS && num <= MAX_TOTAL_PILLS) {
      updateTotalPills(num);
    }
  };

  const handlePlaceboInputChange = (value: string) => {
    setPlaceboDraft(value);
    if (value.trim() === '') return;
    const num = Number(value);
    if (Number.isFinite(num) && num >= 0 && num <= settings.totalPills) {
      updatePlaceboCount(num);
    }
  };

  const handleResetClick = () => {
    onReset();
    setSavedNotice(true);
  };

  const handleJumpClick = () => {
    onJumpToStartDate();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <button
        type="button"
        aria-label="設定モーダルを閉じる"
        onClick={onClose}
        className="animate-sheet-backdrop fixed inset-0 bg-[#3d3133]/30 backdrop-blur-[2px]"
      />

      <div className="animate-sheet-panel sheet-safe-bottom relative z-10 w-full max-w-md rounded-t-[2rem] border border-line bg-white/95 px-5 pt-3 shadow-2xl sm:rounded-[2rem] sm:pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />

        <div className="mb-5 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="settings-modal-title"
                className="text-base font-bold tracking-wide text-cocoa-900"
              >
                服用設定
              </h2>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blush-50 px-2 py-0.5 text-[10px] font-medium text-blush-600">
                  <Check className="h-3 w-3" />
                  保存済み
                </span>
              )}
            </div>
            <p className="text-[11px] text-cocoa-500">
              変更はこの端末に自動保存されます
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-50 text-cocoa-700 transition hover:bg-blush-100 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Start date */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="start-date-input"
                className="flex items-center gap-1.5 text-xs font-medium text-cocoa-700"
              >
                <Calendar className="h-3.5 w-3.5 text-blush-400" />
                服用開始日
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={handleJumpClick}
                  className="font-medium text-cocoa-500 underline decoration-line underline-offset-2 transition hover:text-blush-600"
                >
                  カレンダーで表示
                </button>
                <button
                  type="button"
                  onClick={() => commitChange({ ...settings, startDate: todayKey })}
                  className="rounded-full bg-blush-50 px-2 py-0.5 font-medium text-blush-600 transition hover:bg-blush-100 active:scale-95"
                >
                  今日に設定
                </button>
              </div>
            </div>
            <input
              id="start-date-input"
              type="date"
              value={settings.startDate}
              min={`${MIN_YEAR}-01-01`}
              max={`${MAX_YEAR}-12-31`}
              onChange={(event) => {
                if (event.target.value) {
                  commitChange({ ...settings, startDate: event.target.value });
                }
              }}
              className="tabular-nums w-full rounded-2xl border border-line bg-cream/70 px-4 py-3 text-sm font-medium text-cocoa-900 outline-none transition focus:border-blush-300 focus:bg-white focus:ring-2 focus:ring-blush-200/70"
            />
          </div>

          {/* Pill counts */}
          <div className="grid grid-cols-2 gap-3">
            {/* Total pills */}
            <div>
              <label
                htmlFor="total-pills-input"
                className="mb-1.5 block text-xs font-medium text-cocoa-700"
              >
                ピルの総錠数
              </label>
              <div className="flex items-center rounded-2xl border border-line bg-cream/70 p-1 focus-within:border-blush-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-blush-200/70">
                <button
                  type="button"
                  aria-label="総錠数を1減らす"
                  disabled={settings.totalPills <= MIN_TOTAL_PILLS}
                  onClick={() => updateTotalPills(settings.totalPills - 1)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-blush-50 active:scale-95 disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="total-pills-input"
                  type="number"
                  inputMode="numeric"
                  min={MIN_TOTAL_PILLS}
                  max={MAX_TOTAL_PILLS}
                  value={totalDraft}
                  onChange={(event) => handleTotalInputChange(event.target.value)}
                  onBlur={() => {
                    const num = Number(totalDraft);
                    if (!totalDraft.trim() || !Number.isFinite(num)) {
                      setTotalDraft(String(settings.totalPills));
                    } else {
                      updateTotalPills(num);
                    }
                  }}
                  className="tabular-nums w-full bg-transparent text-center text-base font-bold text-cocoa-900 outline-none"
                />
                <button
                  type="button"
                  aria-label="総錠数を1増やす"
                  disabled={settings.totalPills >= MAX_TOTAL_PILLS}
                  onClick={() => updateTotalPills(settings.totalPills + 1)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-blush-50 active:scale-95 disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Placebo pills */}
            <div>
              <label
                htmlFor="placebo-pills-input"
                className="mb-1.5 block text-xs font-medium text-cocoa-700"
              >
                偽薬の数
              </label>
              <div className="flex items-center rounded-2xl border border-line bg-cream/70 p-1 focus-within:border-lavender-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-lavender-200/80">
                <button
                  type="button"
                  aria-label="偽薬の数を1減らす"
                  disabled={settings.placeboCount <= 0}
                  onClick={() => updatePlaceboCount(settings.placeboCount - 1)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-lavender-50 active:scale-95 disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="placebo-pills-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={settings.totalPills}
                  value={placeboDraft}
                  onChange={(event) => handlePlaceboInputChange(event.target.value)}
                  onBlur={() => {
                    const num = Number(placeboDraft);
                    if (!placeboDraft.trim() || !Number.isFinite(num)) {
                      setPlaceboDraft(String(settings.placeboCount));
                    } else {
                      updatePlaceboCount(num);
                    }
                  }}
                  className="tabular-nums w-full bg-transparent text-center text-base font-bold text-cocoa-900 outline-none"
                />
                <button
                  type="button"
                  aria-label="偽薬の数を1増やす"
                  disabled={settings.placeboCount >= settings.totalPills}
                  onClick={() => updatePlaceboCount(settings.placeboCount + 1)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-lavender-50 active:scale-95 disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Breakdown pill */}
          <div className="flex items-center justify-between rounded-2xl bg-blush-50/70 px-4 py-2.5 text-xs">
            <div className="tabular-nums flex items-center gap-2 text-cocoa-700">
              <span>
                実薬 <strong className="text-blush-600">{activeCount}錠</strong>
              </span>
              <span className="text-cocoa-300">＋</span>
              <span>
                偽薬{' '}
                <strong className="text-lavender-600">
                  {settings.placeboCount}錠
                </strong>
              </span>
              <span className="text-cocoa-300">＝</span>
              <span>
                全 <strong>{settings.totalPills}錠</strong>
              </span>
            </div>
            <span className="text-[10px] text-cocoa-500">自動リピート</span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleResetClick}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-cocoa-500 transition hover:bg-blush-50 hover:text-blush-600 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              初期値（{DEFAULT_TOTAL_PILLS}錠・偽薬{DEFAULT_PLACEBO_COUNT}錠）に戻す
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-blush-500 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blush-600 active:scale-95"
            >
              完了
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
