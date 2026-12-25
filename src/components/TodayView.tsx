import { useMemo, useState } from 'react';
import { CaretDown, CaretLeft, CaretRight, Play, Plus, Snowflake } from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit, TimeOfDay } from '../types/habit';
import {
  addDays,
  formatHeaderDateRu,
  formatWeekdayShortRu,
  getWeekDaysMondayStart,
  parseISODate,
} from '../lib/dates';
import {
  getDaySummary,
  getRemainingFreezesThisWeek,
  isDayFrozen,
  isHabitCompletedOnDate,
  isScheduledOnDate,
} from '../lib/analytics';
import { HabitRow } from './HabitRow';

type FilterValue = 'all' | TimeOfDay;

interface TodayViewProps {
  habits: Habit[];
  completions: CompletionMap;
  freezes: FreezeMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onSelectDate: (iso: string) => void;
  onToggleHabit: (habitId: string) => void;
  onStepHabit: (habitId: string, delta: number) => void;
  onToggleFreeze: (iso: string) => void;
  onOpenDetail: (habitId: string) => void;
  onNewHabit: () => void;
  onStartRoutine?: (incompleteHabits: Habit[]) => void;
}

const FILTER_LABELS: Record<FilterValue, string> = {
  all: 'Все',
  morning: 'Утро',
  afternoon: 'День',
  evening: 'Вечер',
  anytime: 'Любое время',
};

export function TodayView({
  habits,
  completions,
  freezes,
  selectedDate,
  todayIso,
  isDark,
  onSelectDate,
  onToggleHabit,
  onStepHabit,
  onToggleFreeze,
  onOpenDetail,
  onNewHabit,
  onStartRoutine,
}: TodayViewProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [showUnscheduled, setShowUnscheduled] = useState(false);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const summary = getDaySummary(habits, completions, selectedDate);
  const weekDays = getWeekDaysMondayStart(selectedDate);
  const isToday = selectedDate === todayIso;
  const isFuture = selectedDate > todayIso;
  const frozenToday = isDayFrozen(freezes, selectedDate);
  const remainingFreezes = getRemainingFreezesThisWeek(freezes, selectedDate);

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

  return (
    <div className="view-enter space-y-4">
      {/* Compact Day Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] md:text-[30px]">
              {heading}
            </h1>
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayIso)}
                className="pressable rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--accent)]"
              >
                Сегодня
              </button>
            )}
          </div>
          <p className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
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
              className={`pressable flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium ${
                frozenToday
                  ? 'bg-[var(--frost-soft)] text-[var(--frost)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Snowflake size={13} weight={frozenToday ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="hidden sm:inline">{frozenToday ? 'Заморожен' : 'Заморозка'}</span>
            </button>
          )}
          <span
            className={`tabular-nums rounded-full px-3 py-1 text-[13px] font-semibold ${
              summary.percentage >= 100 && summary.scheduledCount > 0
                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
            }`}
          >
            {summary.completedCount}/{summary.scheduledCount}
          </span>
        </div>
      </div>

      {/* Compact 7-day Strip */}
      <div className="card flex items-center gap-1 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => onSelectDate(addDays(selectedDate, -7))}
          aria-label="Предыдущая неделя"
          className="pressable hover-bg flex h-9 w-7 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)]"
        >
          <CaretLeft size={15} weight="bold" />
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
                className={`pressable flex flex-col items-center gap-1 rounded-xl py-1.5 ${
                  selected
                    ? 'bg-[var(--accent)] text-white'
                    : current
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover-bg'
                }`}
              >
                <span className="text-[10.5px] font-medium opacity-85">
                  {formatWeekdayShortRu(iso)}
                </span>
                <span className="tabular-nums text-[13px] font-semibold leading-none">{num}</span>
                <span
                  className="h-1 w-1 rounded-full"
                  style={{
                    backgroundColor: selected
                      ? doneAll || frozen
                        ? '#ffffff'
                        : 'rgba(255,255,255,0.35)'
                      : frozen
                        ? 'var(--frost)'
                        : doneAll
                          ? 'var(--success-fill)'
                          : ds.progressRatio > 0
                            ? 'var(--accent)'
                            : 'transparent',
                  }}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSelectDate(addDays(selectedDate, 7))}
          aria-label="Следующая неделя"
          className="pressable hover-bg flex h-9 w-7 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)]"
        >
          <CaretRight size={15} weight="bold" />
        </button>
      </div>

      {/* Filters + Routine Runner CTA */}
      {(timeGroups.length > 1 || (onStartRoutine && incompleteScheduled.length >= 2 && !isFuture)) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Время суток">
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
                    className={`pressable rounded-full px-3 py-1 text-[12.5px] font-medium ${
                      active
                        ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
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
              className="pressable flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3.5 text-[12.5px] font-semibold text-[var(--accent)]"
            >
              <Play size={12} weight="fill" aria-hidden="true" />
              <span>Запустить цепочку ({incompleteScheduled.length})</span>
            </button>
          )}
        </div>
      )}

      {/* Habits list — immediately above the fold! */}
      {activeHabits.length === 0 ? (
        <div className="card flex flex-col items-center rounded-2xl px-6 py-12 text-center">
          <h2 className="text-[18px] font-semibold">Список пока пуст</h2>
          <p className="mt-1.5 max-w-[300px] text-[14px] text-[var(--text-secondary)]">
            Добавьте первую привычку — она сразу появится здесь.
          </p>
          <button
            type="button"
            onClick={onNewHabit}
            className="pressable mt-5 flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-[14px] font-semibold text-white"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            Новая привычка
          </button>
        </div>
      ) : filteredScheduled.length === 0 ? (
        <div className="card rounded-2xl px-5 py-8 text-center text-[14px] text-[var(--text-secondary)]">
          На этот день привычки не запланированы.
        </div>
      ) : (
        <div className="space-y-2">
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
      )}

      {/* Collapsible unscheduled */}
      {unscheduled.length > 0 && (
        <div className="card rounded-2xl px-4 py-3">
          <button
            type="button"
            onClick={() => setShowUnscheduled((v) => !v)}
            aria-expanded={showUnscheduled}
            className="flex w-full items-center justify-between text-[13.5px] font-medium text-[var(--text-secondary)]"
          >
            <span>Другие дни ({unscheduled.length})</span>
            <CaretDown
              size={15}
              weight="bold"
              className={`transition-transform duration-150 ${showUnscheduled ? 'rotate-180' : ''}`}
            />
          </button>
          {showUnscheduled && (
            <div className="mt-3 space-y-2">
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
        </div>
      )}
    </div>
  );
}
