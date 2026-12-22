import { CalendarHeart, Sparkles } from 'lucide-react';
import {
  diffDateKeys,
  formatJapaneseDate,
  formatShortJapaneseDate,
} from '../lib/date';
import { getNextTurnStartDate, getPillInfoForDate } from '../lib/schedule';
import type { PillSettings } from '../types/pill';

interface PillStatusCardProps {
  selectedDateKey: string;
  todayKey: string;
  settings: PillSettings;
}

export function PillStatusCard({
  selectedDateKey,
  todayKey,
  settings,
}: PillStatusCardProps) {
  const pill = getPillInfoForDate(selectedDateKey, settings);
  const isToday = selectedDateKey === todayKey;
  const dateLabel = formatJapaneseDate(selectedDateKey);

  if (!pill) {
    const daysUntilStart = diffDateKeys(settings.startDate, selectedDateKey);
    return (
      <section className="card-surface rounded-[1.75rem] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-cocoa-500">
              <span>{dateLabel}</span>
              {isToday && (
                <span className="rounded-full bg-blush-100 px-2 py-0.5 text-[10px] font-bold text-blush-600">
                  今日
                </span>
              )}
            </div>
            <p className="text-base font-bold text-cocoa-900">
              服用開始前です
            </p>
            <p className="mt-1 text-xs text-cocoa-500 tabular-nums">
              開始日：{formatJapaneseDate(settings.startDate)}
              {daysUntilStart !== null && daysUntilStart > 0
                ? `（あと${daysUntilStart}日）`
                : ''}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush-50 text-blush-400">
            <CalendarHeart className="h-5 w-5" />
          </div>
        </div>
      </section>
    );
  }

  const isActive = pill.phase === 'active';
  const nextTurnDate = getNextTurnStartDate(selectedDateKey, settings);
  const activeRatio = (pill.activeCount / pill.totalPills) * 100;
  const progressRatio = ((pill.pillNumber - 0.5) / pill.totalPills) * 100;

  return (
    <section
      className="card-surface relative overflow-hidden rounded-[1.75rem] px-5 py-4"
      aria-live="polite"
    >
      <div
        aria-hidden="true"
        className={[
          'pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl transition-colors duration-300',
          isActive ? 'bg-blush-200/45' : 'bg-lavender-200/55',
        ].join(' ')}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-cocoa-500">
            <span className="font-medium">{dateLabel}</span>
            {isToday && (
              <span className="rounded-full bg-blush-500 px-2 py-0.5 text-[10px] font-bold text-white">
                今日
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-xs font-medium text-cocoa-500 tabular-nums">
              第{pill.turn}ターン
            </span>
            <span className="text-2xl font-bold leading-none tracking-tight text-cocoa-900 tabular-nums">
              {pill.pillNumber}
              <span className="ml-0.5 text-sm font-medium text-cocoa-500">
                錠目 / {pill.totalPills}錠
              </span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={[
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide',
              isActive
                ? 'bg-blush-100 text-blush-600'
                : 'border border-dashed border-lavender-400 bg-lavender-50 text-lavender-600',
            ].join(' ')}
          >
            <span
              className={[
                'h-2 w-2 rounded-full',
                isActive ? 'bg-blush-500' : 'border border-lavender-500 bg-white',
              ].join(' ')}
            />
            {isActive ? '実薬' : '偽薬'}
          </span>

          {pill.isTurnStart && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-blush-600">
              <Sparkles className="h-3 w-3" />
              新ターン開始日
            </span>
          )}
          {pill.isPlaceboStart && !pill.isTurnStart && (
            <span className="text-[10px] font-medium text-lavender-600">
              偽薬スタート
            </span>
          )}
        </div>
      </div>

      {/* Turn progress bar */}
      <div className="relative mt-4">
        <div className="relative flex h-2.5 w-full overflow-hidden rounded-full bg-blush-50">
          {pill.activeCount > 0 && (
            <div
              className="h-full bg-gradient-to-r from-blush-200 to-blush-300"
              style={{ width: `${activeRatio}%` }}
            />
          )}
          {pill.placeboCount > 0 && (
            <div
              className="h-full bg-lavender-200"
              style={{ width: `${100 - activeRatio}%` }}
            />
          )}
        </div>
        <span
          aria-hidden="true"
          className={[
            'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm transition-all duration-300',
            isActive ? 'bg-blush-500' : 'bg-lavender-500',
          ].join(' ')}
          style={{ left: `${Math.min(97, Math.max(3, progressRatio))}%` }}
        />
      </div>

      <div className="relative mt-2.5 flex items-center justify-between text-[11px] text-cocoa-500 tabular-nums">
        <span>
          {isActive ? '実薬' : '偽薬'} {pill.phaseDay} / {pill.phaseTotal}日目
        </span>
        {nextTurnDate && (
          <span>
            次ターン開始：{formatShortJapaneseDate(nextTurnDate)}
          </span>
        )}
      </div>
    </section>
  );
}
