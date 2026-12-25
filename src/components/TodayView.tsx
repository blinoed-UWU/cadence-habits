import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  CaretDown,
  CaretLeft,
  CaretRight,
  CloudRain,
  Pause,
  Planet,
  Play,
  Plus,
  Smiley,
  SmileyBlank,
  SmileyMeh,
  SmileySad,
  SmileyWink,
  Snowflake,
  SpeakerSlash,
} from '@phosphor-icons/react';
import type {
  CompletionMap,
  FreezeMap,
  Habit,
  MoodLevel,
  MoodMap,
  RhythmRank,
  TimeOfDay,
} from '../types/habit';
import {
  addDays,
  formatHeaderDateRu,
  formatWeekdayShortRu,
  getWeekDaysMondayStart,
  parseISODate,
} from '../lib/dates';
import {
  getAverageRate,
  getDaySummary,
  getRemainingFreezesThisWeek,
  isDayFrozen,
  isHabitCompletedOnDate,
  isScheduledOnDate,
} from '../lib/analytics';
import { setAmbientMode, stopAmbient, type AmbientMode } from '../lib/ambient';
import { playTap, playTimerDone } from '../lib/sound';
import { ChronometerDial } from './ChronometerDial';
import { HabitRow } from './HabitRow';

type FilterValue = 'all' | TimeOfDay;

interface TodayViewProps {
  habits: Habit[];
  completions: CompletionMap;
  moods: MoodMap;
  freezes: FreezeMap;
  rank: RhythmRank;
  todayFocusMinutes: number;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  soundEnabled: boolean;
  onSelectDate: (iso: string) => void;
  onToggleHabit: (habitId: string) => void;
  onStepHabit: (habitId: string, delta: number) => void;
  onToggleFreeze: (iso: string) => void;
  onSetMood: (level: MoodLevel | null) => void;
  onOpenDetail: (habitId: string) => void;
  onNewHabit: () => void;
  onCompleteFocusSession: (habitId: string | null, minutes: number) => void;
  onOpenFocusTab: () => void;
  onStartRoutine?: (incompleteHabits: Habit[]) => void;
}

const FILTER_LABELS: Record<FilterValue, string> = {
  all: 'Все',
  morning: 'Утро',
  afternoon: 'День',
  evening: 'Вечер',
  anytime: 'Любое',
};

const MOOD_OPTIONS: { level: MoodLevel; label: string; Icon: typeof Smiley }[] = [
  { level: 1, label: 'Тяжело', Icon: SmileySad },
  { level: 2, label: 'Устало', Icon: SmileyBlank },
  { level: 3, label: 'Ровно', Icon: SmileyMeh },
  { level: 4, label: 'Хорошо', Icon: Smiley },
  { level: 5, label: 'Отлично', Icon: SmileyWink },
];

const QUICK_PRESETS = [5, 15, 25];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TodayView({
  habits,
  completions,
  moods,
  freezes,
  rank,
  todayFocusMinutes,
  selectedDate,
  todayIso,
  isDark,
  soundEnabled,
  onSelectDate,
  onToggleHabit,
  onStepHabit,
  onToggleFreeze,
  onSetMood,
  onOpenDetail,
  onNewHabit,
  onCompleteFocusSession,
  onOpenFocusTab,
  onStartRoutine,
}: TodayViewProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [showUnscheduled, setShowUnscheduled] = useState(false);

  // Desktop contextual rail quick chronometer
  const [quickMin, setQuickMin] = useState(25);
  const [quickSec, setQuickSec] = useState(25 * 60);
  const [quickRunning, setQuickRunning] = useState(false);
  const [quickAmbient, setQuickAmbient] = useState<AmbientMode>('off');
  const finishedRef = useRef(false);

  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (!quickRunning) return;
    const id = window.setInterval(() => {
      setQuickSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quickRunning]);

  useEffect(() => {
    if (quickSec === 0 && quickRunning && !finishedRef.current) {
      finishedRef.current = true;
      setQuickRunning(false);
      stopAmbient();
      playTimerDone(soundEnabled);
      onCompleteFocusSession(null, quickMin);
    }
  }, [quickSec, quickRunning, soundEnabled, onCompleteFocusSession, quickMin]);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const summary = getDaySummary(habits, completions, selectedDate);
  const weekDays = getWeekDaysMondayStart(selectedDate);
  const weekAvg = getAverageRate(habits, completions, todayIso, 7);
  const isToday = selectedDate === todayIso;
  const isFuture = selectedDate > todayIso;
  const frozenToday = isDayFrozen(freezes, selectedDate);
  const remainingFreezes = getRemainingFreezesThisWeek(freezes, selectedDate);
  const currentMood = moods[selectedDate] ?? null;

  const { scheduled, unscheduled } = useMemo(() => {
    const s: Habit[] = [];
    const u: Habit[] = [];
    for (const h of activeHabits) {
      if (isScheduledOnDate(h, selectedDate)) s.push(h);
      else u.push(h);
    }
    return { scheduled: s, unscheduled: u };
  }, [activeHabits, selectedDate]);

  const timeGroups = useMemo(() => {
    const set = new Set<TimeOfDay>(scheduled.map((h) => h.timeOfDay));
    return Array.from(set);
  }, [scheduled]);

  const filteredScheduled = useMemo(() => {
    if (filter === 'all') return scheduled;
    return scheduled.filter((h) => h.timeOfDay === filter);
  }, [scheduled, filter]);

  const incompleteScheduled = useMemo(
    () => scheduled.filter((h) => !isHabitCompletedOnDate(h, completions, selectedDate)),
    [scheduled, completions, selectedDate]
  );

  const heading = isToday
    ? 'Сегодня'
    : selectedDate === addDays(todayIso, -1)
      ? 'Вчера'
      : selectedDate === addDays(todayIso, 1)
        ? 'Завтра'
        : formatWeekdayShortRu(selectedDate);

  const quickProgress = Math.max(0, Math.min(1, 1 - quickSec / (quickMin * 60)));

  const handleQuickPreset = (min: number) => {
    playTap(soundEnabled);
    setQuickRunning(false);
    finishedRef.current = false;
    setQuickMin(min);
    setQuickSec(min * 60);
  };

  const handleQuickToggle = () => {
    playTap(soundEnabled);
    if (quickSec === 0) {
      finishedRef.current = false;
      setQuickSec(quickMin * 60);
    }
    setQuickRunning((prev) => {
      const next = !prev;
      if (next && quickAmbient !== 'off') setAmbientMode(quickAmbient);
      else if (!next) stopAmbient();
      return next;
    });
  };

  const handleQuickReset = () => {
    playTap(soundEnabled);
    setQuickRunning(false);
    stopAmbient();
    finishedRef.current = false;
    setQuickSec(quickMin * 60);
  };

  const handleQuickAmbient = (mode: AmbientMode) => {
    playTap(soundEnabled);
    const next = quickAmbient === mode ? 'off' : mode;
    setQuickAmbient(next);
    setAmbientMode(next);
  };

  return (
    <div className="view-enter grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
      {/* Primary Ledger Column */}
      <div className="min-w-0 space-y-5">
        {/* Clean Editorial Day Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em] md:text-[32px]">
                {heading}
              </h1>
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayIso)}
                  className="pressable text-[13px] font-medium text-[var(--accent)] hover:underline"
                >
                  Вернуться
                </button>
              )}
            </div>
            <p className="font-mono mt-1 text-[12px] text-[var(--text-tertiary)]">
              {formatHeaderDateRu(selectedDate)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isFuture && activeHabits.length > 0 && (
              <button
                type="button"
                onClick={() => onToggleFreeze(selectedDate)}
                aria-pressed={frozenToday}
                title={
                  frozenToday
                    ? 'Снять заморозку дня'
                    : `Заморозить день (осталось ${remainingFreezes}/1 на неделе)`
                }
                className={`pressable flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12.5px] font-medium ${
                  frozenToday
                    ? 'border-[var(--frost)]/40 bg-[var(--frost-soft)] text-[var(--frost)]'
                    : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover-bg'
                }`}
              >
                <Snowflake size={14} weight={frozenToday ? 'fill' : 'regular'} aria-hidden="true" />
                <span className="hidden sm:inline">{frozenToday ? 'Заморожен' : 'Заморозка'}</span>
              </button>
            )}
            <span
              className={`font-mono flex h-8 items-center rounded-[8px] border px-2.5 text-[12px] ${
                summary.scheduledCount > 0 && summary.completedCount === summary.scheduledCount
                  ? 'border-[var(--success)]/35 bg-[var(--success-soft)] text-[var(--success)]'
                  : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              {summary.completedCount}/{summary.scheduledCount}
            </span>
          </div>
        </div>

        {/* 7-day Horizontal Cadence Strip */}
        <div className="card flex items-center gap-1 rounded-[12px] p-1.5">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -7))}
            aria-label="Предыдущая неделя"
            className="pressable hover-bg flex h-12 w-8 shrink-0 items-center justify-center rounded-[8px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <CaretLeft size={14} weight="bold" />
          </button>

          <div className="grid flex-1 grid-cols-7 gap-1">
            {weekDays.map((iso) => {
              const num = parseISODate(iso).getDate();
              const ds = getDaySummary(habits, completions, iso);
              const selected = iso === selectedDate;
              const current = iso === todayIso;
              const frozen = isDayFrozen(freezes, iso);
              const doneAll = ds.scheduledCount > 0 && ds.completedCount === ds.scheduledCount;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onSelectDate(iso)}
                  aria-pressed={selected}
                  aria-label={`${formatHeaderDateRu(iso)}: ${ds.completedCount} из ${ds.scheduledCount}`}
                  className={`pressable flex h-12 flex-col items-center justify-center gap-1 rounded-[8px] px-1 ${
                    selected
                      ? 'surface-active border border-[var(--border-strong)] text-[var(--text-primary)]'
                      : current
                        ? 'text-[var(--accent)] hover-bg'
                        : 'text-[var(--text-secondary)] hover-bg'
                  }`}
                >
                  <span className="text-[11px] leading-none text-[var(--text-tertiary)]">
                    {formatWeekdayShortRu(iso)}
                  </span>
                  <span className="font-mono text-[12.5px] font-medium leading-none">{num}</span>
                  <span className="h-[3px] w-6 overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                    <span
                      className="block h-full origin-left rounded-[2px]"
                      style={{
                        transform: `scaleX(${frozen ? 1 : ds.progressRatio})`,
                        backgroundColor: frozen
                          ? 'var(--frost)'
                          : doneAll
                            ? 'var(--success-fill)'
                            : 'var(--accent)',
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 7))}
            aria-label="Следующая неделя"
            className="pressable hover-bg flex h-12 w-8 shrink-0 items-center justify-center rounded-[8px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <CaretRight size={14} weight="bold" />
          </button>
        </div>

        {/* Filters + Routine Runner Trigger */}
        {(timeGroups.length > 1 || (onStartRoutine && incompleteScheduled.length >= 2 && !isFuture)) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Время суток">
              {timeGroups.length > 1 &&
                (['all', ...timeGroups] as FilterValue[]).map((value) => {
                  const active = filter === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(value)}
                      className={`pressable h-8 rounded-[8px] px-3 text-[13px] font-medium ${
                        active
                          ? 'surface-active border border-[var(--border-strong)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover-bg'
                      }`}
                    >
                      {FILTER_LABELS[value]}
                    </button>
                  );
                })}
            </div>

            {onStartRoutine && incompleteScheduled.length >= 2 && !isFuture && (
              <button
                type="button"
                onClick={() => onStartRoutine(incompleteScheduled)}
                className="pressable flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--accent-soft)] px-3 text-[13px] font-medium text-[var(--accent)] hover:opacity-90"
              >
                <Play size={12} weight="fill" aria-hidden="true" />
                <span>Запустить цепочку ({incompleteScheduled.length})</span>
              </button>
            )}
          </div>
        )}

        {/* Ruled Habit Ledger (ONE unified container, zero card-spam) */}
        {activeHabits.length === 0 ? (
          <div className="card flex flex-col items-start rounded-[12px] px-6 py-10">
            <h2 className="text-[18px] font-medium">Список привычек пуст</h2>
            <p className="mt-1.5 max-w-[38ch] text-[14px] text-[var(--text-secondary)]">
              Добавьте первую привычку, чтобы начать вести дневной ритм без лишних шаблонов.
            </p>
            <button
              type="button"
              onClick={onNewHabit}
              className="pressable mt-5 flex h-9 items-center gap-2 rounded-[8px] bg-[var(--text-primary)] px-4 text-[13.5px] font-medium text-[var(--bg-canvas)]"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
              Новая привычка
            </button>
          </div>
        ) : filteredScheduled.length === 0 ? (
          <div className="card rounded-[12px] px-5 py-8 text-[14px] text-[var(--text-secondary)]">
            На выбранный день привычки не запланированы.
          </div>
        ) : (
          <section className="card overflow-hidden rounded-[12px]" aria-label="Привычки на день">
            <div className="divide-y divide-[var(--border)]">
              {filteredScheduled.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  completions={completions}
                  freezes={freezes}
                  selectedDate={selectedDate}
                  todayIso={todayIso}
                  isDark={isDark}
                  onToggle={onToggleHabit}
                  onStep={onStepHabit}
                  onOpenDetail={onOpenDetail}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onNewHabit}
              className="pressable flex h-12 w-full items-center gap-2.5 border-t border-[var(--border)] px-4 text-[13.5px] font-medium text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
              <span>Добавить привычку</span>
            </button>
          </section>
        )}

        {/* Collapsible Unscheduled Section */}
        {unscheduled.length > 0 && (
          <section className="card overflow-hidden rounded-[12px]">
            <button
              type="button"
              onClick={() => setShowUnscheduled((v) => !v)}
              aria-expanded={showUnscheduled}
              className="flex h-12 w-full items-center justify-between px-4 text-[13.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <span>Другие дни ({unscheduled.length})</span>
              <CaretDown
                size={14}
                className={`transition-transform duration-150 ${showUnscheduled ? 'rotate-180' : ''}`}
              />
            </button>
            {showUnscheduled && (
              <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {unscheduled.map((habit) => (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    completions={completions}
                    freezes={freezes}
                    selectedDate={selectedDate}
                    todayIso={todayIso}
                    isDark={isDark}
                    onToggle={onToggleHabit}
                    onStep={onStepHabit}
                    onOpenDetail={onOpenDetail}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Desktop Contextual Studio Rail (xl >= 1280px) */}
      <aside className="hidden space-y-4 xl:block" aria-label="Панель фокуса и ритма">
        {/* Quick Focus Chronometer */}
        <section className="card rounded-[12px] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-medium">Быстрый фокус</h2>
            <button
              type="button"
              onClick={onOpenFocusTab}
              aria-label="Открыть вкладку Фокус"
              className="pressable hover-bg flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="mt-3 flex justify-center">
            <ChronometerDial
              size={136}
              progress={quickProgress}
              displayText={formatClock(quickSec)}
              compact
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] p-1">
            {QUICK_PRESETS.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => handleQuickPreset(min)}
                className={`pressable font-mono h-7 rounded-[6px] text-[11px] ${
                  quickMin === min
                    ? 'surface-active text-[var(--text-primary)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {min}м
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={handleQuickToggle}
              className="pressable flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--accent)] text-[13px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              {quickRunning ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
              <span>{quickRunning ? 'Пауза' : 'Старт'}</span>
            </button>
            <button
              type="button"
              onClick={handleQuickReset}
              aria-label="Сбросить таймер"
              className="pressable hover-bg flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--text-secondary)]"
            >
              <ArrowCounterClockwise size={14} />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-1 border-t border-[var(--border)] pt-3">
            {(
              [
                { id: 'off', label: 'Тишина', Icon: SpeakerSlash },
                { id: 'rain', label: 'Дождь', Icon: CloudRain },
                { id: 'drone', label: 'Космос', Icon: Planet },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = quickAmbient === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleQuickAmbient(id)}
                  className={`pressable flex h-7 flex-1 items-center justify-center gap-1 rounded-[6px] text-[11.5px] ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon size={12} weight={active ? 'fill' : 'regular'} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Mood Selector */}
        <section className="card rounded-[12px] p-4">
          <h2 className="text-[14px] font-medium">Самочувствие</h2>
          <div className="mt-3 grid grid-cols-5 gap-1">
            {MOOD_OPTIONS.map(({ level, label, Icon }) => {
              const selected = currentMood === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-label={label}
                  aria-pressed={selected}
                  title={label}
                  onClick={() => onSetMood(selected ? null : level)}
                  className={`pressable flex h-9 items-center justify-center rounded-[8px] border ${
                    selected
                      ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent bg-[var(--bg-canvas)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={18} weight={selected ? 'fill' : 'regular'} />
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Rhythm Summary */}
        <section className="card rounded-[12px] p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[14px] font-medium">Ритм недели</h2>
            <span className="font-mono text-[16px] font-medium text-[var(--text-primary)]">
              {weekAvg}%
            </span>
          </div>
          <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-3 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Фокус сегодня</span>
              <span className="font-mono text-[12px] text-[var(--text-primary)]">
                {todayFocusMinutes} мин
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Уровень</span>
              <span className="font-mono text-[12px] text-[var(--text-primary)]">
                {rank.level} / {rank.title}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Опыт</span>
              <span className="font-mono text-[12px] text-[var(--accent)]">
                {rank.xp} XP
              </span>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
