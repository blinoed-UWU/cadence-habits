import { useMemo, useState } from 'react';
import { CaretDown, Plus, Sparkle } from '@phosphor-icons/react';
import type { CompletionMap, Habit, TimeOfDay } from '../types/habit';
import { isScheduledOnDate } from '../lib/analytics';
import { ActivityHero } from './ActivityHero';
import { HabitRow } from './HabitRow';

type FilterValue = 'all' | TimeOfDay;

interface TodayViewProps {
  habits: Habit[];
  completions: CompletionMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onSelectDate: (iso: string) => void;
  onToggleHabit: (habitId: string) => void;
  onStepHabit: (habitId: string, delta: number) => void;
  onOpenDetail: (habitId: string) => void;
  onNewHabit: () => void;
  onLoadDemo: () => void;
}

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'morning', label: 'Утро' },
  { value: 'afternoon', label: 'День' },
  { value: 'evening', label: 'Вечер' },
  { value: 'anytime', label: 'В любое время' },
];

export function TodayView({
  habits,
  completions,
  selectedDate,
  todayIso,
  isDark,
  onSelectDate,
  onToggleHabit,
  onStepHabit,
  onOpenDetail,
  onNewHabit,
  onLoadDemo,
}: TodayViewProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [showUnscheduled, setShowUnscheduled] = useState(false);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const { scheduled, unscheduled } = useMemo(() => {
    const s: Habit[] = [];
    const u: Habit[] = [];
    for (const h of activeHabits) {
      if (isScheduledOnDate(h, selectedDate)) {
        s.push(h);
      } else {
        u.push(h);
      }
    }
    return { scheduled: s, unscheduled: u };
  }, [activeHabits, selectedDate]);

  const filteredScheduled = useMemo(() => {
    if (filter === 'all') return scheduled;
    return scheduled.filter((h) => h.timeOfDay === filter);
  }, [scheduled, filter]);

  return (
    <div className="space-y-5">
      <ActivityHero
        habits={habits}
        completions={completions}
        selectedDate={selectedDate}
        todayIso={todayIso}
        onSelectDate={onSelectDate}
      />

      {activeHabits.length === 0 ? (
        <section className="surface-card flex flex-col items-center rounded-[24px] px-6 py-14 text-center">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"
            aria-hidden="true"
          >
            <Sparkle size={24} weight="regular" />
          </span>
          <h2 className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Пока ни одной привычки
          </h2>
          <p className="mt-1.5 max-w-[360px] text-[14px] leading-relaxed text-[var(--text-secondary)]">
            Начните с одной простой цели на каждый день или загрузите пример с историей, чтобы
            сразу посмотреть графики.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onNewHabit}
              className="pressable flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-[14px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              Создать привычку
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="pressable hover-surface h-10 rounded-full bg-[var(--bg-subtle)] px-5 text-[14px] font-medium text-[var(--text-primary)]"
            >
              Загрузить демо-данные
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="surface-card rounded-[24px] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Список на день
              </h2>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Фильтр по времени суток"
              >
                {FILTERS.map((item) => {
                  const active = filter === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(item.value)}
                      className={`pressable rounded-full px-3 py-1 text-[12.5px] font-medium whitespace-nowrap ${
                        active
                          ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredScheduled.length === 0 ? (
              <div className="rounded-2xl bg-[var(--bg-subtle)]/50 px-5 py-8 text-center">
                <p className="text-[14px] text-[var(--text-secondary)]">
                  {filter === 'all'
                    ? 'На этот день привычки не запланированы.'
                    : 'В выбранное время привычек нет.'}
                </p>
                {filter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="pressable mt-2.5 text-[13px] font-medium text-[var(--accent)]"
                  >
                    Показать все привычки
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredScheduled.map((habit) => (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    completions={completions}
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

          {unscheduled.length > 0 && (
            <section className="surface-card rounded-[20px] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setShowUnscheduled((v) => !v)}
                aria-expanded={showUnscheduled}
                className="flex w-full items-center justify-between py-1 text-left"
              >
                <span className="text-[13.5px] font-medium text-[var(--text-secondary)]">
                  Не запланированы на этот день ({unscheduled.length})
                </span>
                <CaretDown
                  size={15}
                  weight="bold"
                  className={`text-[var(--text-secondary)] transition-transform duration-200 ${
                    showUnscheduled ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {showUnscheduled && (
                <div className="mt-2 space-y-1 border-t border-[var(--border-hairline)] pt-2">
                  {unscheduled.map((habit) => (
                    <HabitRow
                      key={habit.id}
                      habit={habit}
                      completions={completions}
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
        </>
      )}
    </div>
  );
}
