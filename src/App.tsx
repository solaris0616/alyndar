import { useEffect, useMemo, useState } from 'react';
import { Settings } from 'lucide-react';
import { MonthCalendar } from './components/MonthCalendar';
import { PillStatusCard } from './components/PillStatusCard';
import { SettingsModal } from './components/SettingsModal';
import { YearMonthPicker } from './components/YearMonthPicker';
import {
  clampYearMonth,
  getCurrentYearMonth,
  getTodayDateKey,
  parseDateKey,
} from './lib/date';
import {
  loadSettings,
  resetStoredSettings,
  saveSettings,
} from './lib/storage';
import type { PillSettings, YearMonth } from './types/pill';

export function App() {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const currentMonth = useMemo(() => getCurrentYearMonth(), []);

  const [settings, setSettings] = useState<PillSettings>(() => loadSettings());
  const [viewMonth, setViewMonth] = useState<YearMonth>(currentMonth);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const handleChangeMonth = (nextMonth: YearMonth) => {
    setViewMonth(clampYearMonth(nextMonth));
  };

  const handleReset = () => {
    const defaults = resetStoredSettings();
    setSettings(defaults);
  };

  const handleJumpToStartDate = () => {
    const parsed = parseDateKey(settings.startDate);
    if (!parsed) return;
    setViewMonth(clampYearMonth({ year: parsed.year, month: parsed.month }));
    setSelectedDateKey(settings.startDate);
  };

  return (
    <div className="safe-bottom mx-auto flex min-h-svh w-full max-w-md flex-col px-4 pt-4">
      {/* Header */}
      <header className="mb-4 flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-blush-100 via-white to-lavender-100 shadow-xs ring-1 ring-line">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="10"
                cy="12"
                r="5.5"
                fill="#e99cb0"
                fillOpacity="0.9"
              />
              <circle
                cx="15.5"
                cy="12"
                r="4.2"
                fill="#fcf8f6"
                stroke="#998cb8"
                strokeWidth="1.5"
                strokeDasharray="2.2 1.8"
              />
            </svg>
          </div>
          <h1 className="font-display text-2xl font-semibold leading-none tracking-wide text-cocoa-900">
            alyndar
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="服用設定を開く"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/85 text-cocoa-700 shadow-2xs transition hover:bg-blush-50 hover:text-blush-600 active:scale-95"
        >
          <Settings className="h-[18px] w-[18px]" />
        </button>
      </header>

      {/* Main content */}
      <main className="flex flex-1 flex-col gap-4">
        <PillStatusCard
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          settings={settings}
        />

        <MonthCalendar
          viewMonth={viewMonth}
          currentMonth={currentMonth}
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          settings={settings}
          onChangeMonth={handleChangeMonth}
          onSelectDate={setSelectedDateKey}
          onOpenPicker={() => setPickerOpen(true)}
        />
      </main>

      {/* Footer */}
      <footer className="mt-6 px-2 text-center">
        <p className="text-[10px] leading-relaxed text-cocoa-500/85">
          ※本アプリは服薬管理の目安を表示するものです。
          <br />
          実際の服用方法や休薬期間は、必ず医師・薬剤師の指示に従ってください。
        </p>
        <p className="mt-2 font-display text-xs tracking-widest text-cocoa-300">
          alyndar
        </p>
      </footer>

      <YearMonthPicker
        isOpen={pickerOpen}
        value={viewMonth}
        currentMonth={currentMonth}
        onSelect={handleChangeMonth}
        onClose={() => setPickerOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        todayKey={todayKey}
        onChange={setSettings}
        onReset={handleReset}
        onJumpToStartDate={handleJumpToStartDate}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
