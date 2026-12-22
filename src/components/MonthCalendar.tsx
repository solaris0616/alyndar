import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  canGoNextMonth,
  canGoPrevMonth,
  isSameYearMonth,
  shiftYearMonth,
} from '../lib/date';
import { buildMonthCalendar, getMonthSummary } from '../lib/schedule';
import type { CalendarCell, PillSettings, YearMonth } from '../types/pill';

interface MonthCalendarProps {
  viewMonth: YearMonth;
  currentMonth: YearMonth;
  selectedDateKey: string;
  todayKey: string;
  settings: PillSettings;
  onChangeMonth: (ym: YearMonth) => void;
  onSelectDate: (dateKey: string) => void;
  onOpenPicker: () => void;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

const SWIPE_THRESHOLD_PX = 52;
const SWIPE_VELOCITY_PX_PER_MS = 0.38;
const TRANSITION_MS = 260;

interface MonthGridProps {
  cells: CalendarCell[];
  selectedDateKey: string;
  onSelectDate: (dateKey: string, inCurrentMonth: boolean) => void;
}

function MonthGrid({ cells, selectedDateKey, onSelectDate }: MonthGridProps) {
  return (
    <div className="grid grid-cols-7 gap-y-2 px-1 py-1">
      {cells.map((cell) => {
        const isSelected = cell.dateKey === selectedDateKey;
        const pill = cell.pill;
        const isActive = pill?.phase === 'active';
        const isPlacebo = pill?.phase === 'placebo';
        const isSunday = cell.dayOfWeek === 0;
        const isSaturday = cell.dayOfWeek === 6;

        const dayCircleClass = isActive
          ? 'bg-blush-200/85 text-blush-600 font-bold'
          : isPlacebo
            ? 'bg-lavender-100 text-lavender-600 border border-dashed border-lavender-400 font-bold'
            : isSunday
              ? 'text-[#c96f82] font-medium'
              : isSaturday
                ? 'text-[#7b7ca8] font-medium'
                : 'text-cocoa-900 font-medium';

        const todayRingClass = cell.isToday
          ? isPlacebo
            ? 'ring-2 ring-lavender-500 ring-offset-2 ring-offset-white'
            : 'ring-2 ring-blush-500 ring-offset-2 ring-offset-white'
          : '';

        return (
          <button
            key={cell.dateKey}
            type="button"
            onClick={() => onSelectDate(cell.dateKey, cell.inCurrentMonth)}
            aria-label={[
              `${cell.year}年${cell.month}月${cell.day}日`,
              cell.isToday ? '今日' : '',
              pill ? `第${pill.turn}ターン ${isActive ? '実薬' : '偽薬'}` : '服用前',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-pressed={isSelected}
            className={[
              'relative flex h-12 flex-col items-center justify-center rounded-2xl transition active:scale-[0.94]',
              isSelected
                ? 'bg-blush-50/75 shadow-[inset_0_0_0_1px_rgba(234,168,184,0.8)]'
                : 'hover:bg-blush-50/45',
              !cell.inCurrentMonth ? 'opacity-35' : '',
            ].join(' ')}
          >
            {/* Turn start accent dot */}
            {pill?.isTurnStart && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#d48b7c]"
              />
            )}

            {/* Day number colored by active / placebo */}
            <span
              className={[
                'tabular-nums flex h-9 w-9 items-center justify-center rounded-full text-[13px] leading-none transition-all',
                dayCircleClass,
                todayRingClass,
              ].join(' ')}
            >
              {cell.day}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function MonthCalendar({
  viewMonth,
  currentMonth,
  selectedDateKey,
  todayKey,
  settings,
  onChangeMonth,
  onSelectDate,
  onOpenPicker,
}: MonthCalendarProps) {
  const canPrev = canGoPrevMonth(viewMonth);
  const canNext = canGoNextMonth(viewMonth);
  const isCurrentMonth = isSameYearMonth(viewMonth, currentMonth);

  const prevMonth = useMemo(() => shiftYearMonth(viewMonth, -1), [viewMonth]);
  const nextMonth = useMemo(() => shiftYearMonth(viewMonth, 1), [viewMonth]);

  const prevCells = useMemo(
    () => buildMonthCalendar(prevMonth, settings, todayKey),
    [prevMonth, settings, todayKey],
  );
  const currentCells = useMemo(
    () => buildMonthCalendar(viewMonth, settings, todayKey),
    [viewMonth, settings, todayKey],
  );
  const nextCells = useMemo(
    () => buildMonthCalendar(nextMonth, settings, todayKey),
    [nextMonth, settings, todayKey],
  );

  const summary = useMemo(
    () => getMonthSummary(viewMonth, settings),
    [viewMonth, settings],
  );

  // Swipe / slide state
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const prevPaneRef = useRef<HTMLDivElement | null>(null);
  const currentPaneRef = useRef<HTMLDivElement | null>(null);
  const nextPaneRef = useRef<HTMLDivElement | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [slidePercent, setSlidePercent] = useState(0);
  const [trackHeight, setTrackHeight] = useState<{
    value: number;
    animate: boolean;
  } | null>(null);
  const pendingTimerRef = useRef<number | null>(null);
  const heightRafRef = useRef<number | null>(null);
  const suppressedClickRef = useRef(false);

  const gestureRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    axis: 'undecided' | 'horizontal' | 'vertical';
    lastDx: number;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    axis: 'undecided',
    lastDx: 0,
  });

  useEffect(() => {
    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
      }
      if (heightRafRef.current !== null) {
        window.cancelAnimationFrame(heightRafRef.current);
      }
    };
  }, []);

  const triggerMonthShift = useCallback(
    (direction: -1 | 1) => {
      if (isAnimating) return;
      if (direction === -1 && !canPrev) return;
      if (direction === 1 && !canNext) return;

      const fromHeight = currentPaneRef.current?.offsetHeight ?? null;
      const toHeight =
        (direction === 1 ? nextPaneRef : prevPaneRef).current?.offsetHeight ?? null;
      const shouldAnimateHeight =
        fromHeight !== null && toHeight !== null && fromHeight !== toHeight;

      if (heightRafRef.current !== null) {
        window.cancelAnimationFrame(heightRafRef.current);
        heightRafRef.current = null;
      }

      if (shouldAnimateHeight) {
        setTrackHeight({ value: fromHeight, animate: false });
        heightRafRef.current = window.requestAnimationFrame(() => {
          setTrackHeight({ value: toHeight, animate: true });
          heightRafRef.current = null;
        });
      } else {
        setTrackHeight(null);
      }

      setIsAnimating(true);
      setDragOffsetPx(0);
      setSlidePercent(direction === 1 ? -100 : 100);

      pendingTimerRef.current = window.setTimeout(() => {
        onChangeMonth(shiftYearMonth(viewMonth, direction));
        setIsAnimating(false);
        setSlidePercent(0);
        setTrackHeight(null);
        pendingTimerRef.current = null;
      }, TRANSITION_MS);
    },
    [canNext, canPrev, isAnimating, onChangeMonth, viewMonth],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isAnimating) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp,
      axis: 'undecided',
      lastDx: 0,
    };
    suppressedClickRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (gesture.pointerId !== event.pointerId || isAnimating) return;

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;

    if (gesture.axis === 'undecided') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      gesture.axis = Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
      if (gesture.axis === 'horizontal') {
        suppressedClickRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }

    if (gesture.axis !== 'horizontal') return;

    gesture.lastDx = dx;
    let resistedDx = dx;
    if ((dx > 0 && !canPrev) || (dx < 0 && !canNext)) {
      resistedDx = dx * 0.22;
    }
    setDragOffsetPx(resistedDx);
  };

  const finishGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (gesture.pointerId !== event.pointerId) return;

    if (gesture.axis === 'horizontal') {
      const dx = gesture.lastDx;
      const elapsed = Math.max(1, event.timeStamp - gesture.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const width = viewportRef.current?.offsetWidth ?? 320;
      const shouldCommit =
        Math.abs(dx) > Math.min(SWIPE_THRESHOLD_PX, width * 0.22) ||
        velocity > SWIPE_VELOCITY_PX_PER_MS;

      if (shouldCommit && dx < 0 && canNext) {
        triggerMonthShift(1);
      } else if (shouldCommit && dx > 0 && canPrev) {
        triggerMonthShift(-1);
      } else {
        setIsAnimating(true);
        setDragOffsetPx(0);
        setSlidePercent(0);
        pendingTimerRef.current = window.setTimeout(() => {
          setIsAnimating(false);
          pendingTimerRef.current = null;
        }, 180);
      }
    }

    gesture.pointerId = null;
    gesture.axis = 'undecided';
    gesture.lastDx = 0;

    window.setTimeout(() => {
      suppressedClickRef.current = false;
    }, 0);
  };

  const handleSelectDate = (dateKey: string, inCurrentMonth: boolean) => {
    if (suppressedClickRef.current) return;
    onSelectDate(dateKey);
    if (!inCurrentMonth) {
      const [y, m] = dateKey.split('-').map(Number);
      onChangeMonth({ year: y, month: m });
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      triggerMonthShift(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      triggerMonthShift(1);
    }
  };

  const trackTransform = `translate3d(calc(${slidePercent}% + ${dragOffsetPx}px), 0, 0)`;

  return (
    <section
      className="card-surface overflow-hidden rounded-[2rem] pb-4 pt-3.5"
      aria-label="服用カレンダー"
      onKeyDown={handleKeyDown}
    >
      {/* Header row */}
      <div className="mb-3 flex items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={() => triggerMonthShift(-1)}
          disabled={!canPrev || isAnimating}
          aria-label="前月"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line/80 bg-white text-cocoa-700 transition hover:bg-blush-50 active:scale-95 disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={onOpenPicker}
            aria-label="年月ピッカーを開く"
            className="group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition hover:bg-blush-50 active:scale-[0.97]"
          >
            <span className="tabular-nums text-lg font-bold tracking-wide text-cocoa-900">
              {viewMonth.year}年{' '}
              <span className="text-blush-600">{viewMonth.month}月</span>
            </span>
            <ChevronDown className="h-4 w-4 text-cocoa-500 transition group-hover:text-blush-500" />
          </button>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                onChangeMonth(currentMonth);
                onSelectDate(todayKey);
              }}
              className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-blush-50 px-2.5 py-0.5 text-[11px] font-medium text-blush-600 transition hover:bg-blush-100 active:scale-95"
            >
              <RotateCcw className="h-3 w-3" />
              今月へ戻る
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => triggerMonthShift(1)}
          disabled={!canNext || isAnimating}
          aria-label="翌月"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line/80 bg-white text-cocoa-700 transition hover:bg-blush-50 active:scale-95 disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="mb-1.5 grid grid-cols-7 px-3">
        {WEEKDAYS.map((day, idx) => (
          <div
            key={day}
            className={[
              'py-1 text-center text-[11px] font-medium tracking-wider',
              idx === 0
                ? 'text-[#c96f82]'
                : idx === 6
                  ? 'text-[#7b7ca8]'
                  : 'text-cocoa-500',
            ].join(' ')}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Swipeable 3-pane calendar viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        className="relative select-none overflow-hidden"
        style={{
          touchAction: 'pan-y',
          ...(trackHeight !== null
            ? {
                height: `${trackHeight.value}px`,
                transition: trackHeight.animate
                  ? `height ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                  : 'none',
              }
            : {}),
        }}
      >
        <div
          className="relative will-change-transform"
          style={{
            transform: trackTransform,
            transition: isAnimating
              ? `transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
              : 'none',
          }}
        >
          {/* Previous month pane */}
          <div
            ref={prevPaneRef}
            className="absolute left-0 top-0 w-full -translate-x-full px-2"
            aria-hidden="true"
          >
            {canPrev ? (
              <MonthGrid
                cells={prevCells}
                selectedDateKey={selectedDateKey}
                onSelectDate={handleSelectDate}
              />
            ) : null}
          </div>

          {/* Current month pane (determines viewport height) */}
          <div ref={currentPaneRef} className="w-full px-2">
            <MonthGrid
              cells={currentCells}
              selectedDateKey={selectedDateKey}
              onSelectDate={handleSelectDate}
            />
          </div>

          {/* Next month pane */}
          <div
            ref={nextPaneRef}
            className="absolute left-0 top-0 w-full translate-x-full px-2"
            aria-hidden="true"
          >
            {canNext ? (
              <MonthGrid
                cells={nextCells}
                selectedDateKey={selectedDateKey}
                onSelectDate={handleSelectDate}
              />
            ) : null}
          </div>
        </div>
      </div>

      {/* Legend & monthly summary */}
      <div className="mx-4 mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-line/80 pt-3 text-[11px] text-cocoa-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-blush-200/85" />
            実薬
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-dashed border-lavender-400 bg-lavender-100" />
            偽薬
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#d48b7c]" />
            新ターン
          </span>
        </div>

        <div className="tabular-nums text-[11px] font-medium text-cocoa-700">
          実薬 {summary.activeDays}日 / 偽薬 {summary.placeboDays}日
        </div>
      </div>
    </section>
  );
}
