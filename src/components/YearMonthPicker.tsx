import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MAX_YEAR, MIN_YEAR, type YearMonth } from '../types/pill';

interface YearMonthPickerProps {
  isOpen: boolean;
  value: YearMonth;
  currentMonth: YearMonth;
  onSelect: (ym: YearMonth) => void;
  onClose: () => void;
}

const YEARS = Array.from(
  { length: MAX_YEAR - MIN_YEAR + 1 },
  (_, index) => MIN_YEAR + index,
);

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

export function YearMonthPicker({
  isOpen,
  value,
  currentMonth,
  onSelect,
  onClose,
}: YearMonthPickerProps) {
  const [draftYear, setDraftYear] = useState(value.year);

  useEffect(() => {
    if (isOpen) {
      setDraftYear(value.year);
    }
  }, [isOpen, value.year]);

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

  const handlePickMonth = (month: number) => {
    onSelect({ year: draftYear, month });
    onClose();
  };

  const handleJumpToday = () => {
    onSelect(currentMonth);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ym-picker-title"
    >
      <button
        type="button"
        aria-label="ピッカーを閉じる"
        onClick={onClose}
        className="animate-sheet-backdrop fixed inset-0 bg-[#3d3133]/30 backdrop-blur-[2px]"
      />

      <div className="animate-sheet-panel sheet-safe-bottom relative z-10 w-full max-w-md rounded-t-[2rem] border border-line bg-white/95 px-5 pt-3 shadow-2xl sm:rounded-[2rem] sm:pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />

        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              id="ym-picker-title"
              className="text-base font-bold tracking-wide text-cocoa-900"
            >
              年月を選択
            </h2>
            <p className="text-[11px] text-cocoa-500 tabular-nums">
              {MIN_YEAR}年1月 〜 {MAX_YEAR}年12月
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

        {/* Year selector */}
        <div className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-line bg-cream px-2 py-2">
          <button
            type="button"
            disabled={draftYear <= MIN_YEAR}
            onClick={() => setDraftYear((y) => Math.max(MIN_YEAR, y - 1))}
            aria-label="前年"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-white active:scale-95 disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <label className="relative flex flex-1 items-center justify-center">
            <span className="sr-only">年</span>
            <select
              value={draftYear}
              onChange={(event) => setDraftYear(Number(event.target.value))}
              className="tabular-nums w-full cursor-pointer appearance-none rounded-xl bg-transparent py-1.5 text-center text-lg font-bold tracking-wider text-cocoa-900 outline-none focus:ring-2 focus:ring-blush-300"
            >
              {YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}年
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={draftYear >= MAX_YEAR}
            onClick={() => setDraftYear((y) => Math.min(MAX_YEAR, y + 1))}
            aria-label="翌年"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-cocoa-700 transition hover:bg-white active:scale-95 disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Month grid */}
        <div className="grid grid-cols-4 gap-2">
          {MONTHS.map((month) => {
            const isSelected = draftYear === value.year && month === value.month;
            const isCurrent =
              draftYear === currentMonth.year && month === currentMonth.month;

            return (
              <button
                key={month}
                type="button"
                onClick={() => handlePickMonth(month)}
                aria-pressed={isSelected}
                className={[
                  'tabular-nums relative flex h-12 flex-col items-center justify-center rounded-2xl text-sm font-medium transition active:scale-95',
                  isSelected
                    ? 'bg-blush-500 text-white shadow-sm shadow-blush-300/60'
                    : isCurrent
                      ? 'border border-blush-300 bg-blush-50 text-blush-600'
                      : 'border border-line/80 bg-white text-cocoa-700 hover:bg-blush-50',
                ].join(' ')}
              >
                <span>{month}月</span>
                {isCurrent && !isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 h-1 w-1 rounded-full bg-blush-500"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleJumpToday}
            className="flex-1 rounded-full border border-blush-200 bg-blush-50 py-2.5 text-sm font-medium text-blush-600 transition hover:bg-blush-100 active:scale-[0.98]"
          >
            今月（{currentMonth.year}年{currentMonth.month}月）に戻る
          </button>
        </div>
      </div>
    </div>
  );
}
