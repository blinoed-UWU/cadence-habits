import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CaretDown,
  Plus,
  Smiley,
  SmileyBlank,
  SmileyMeh,
  SmileySad,
  SmileyWink,
  Sparkle,
} from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit, MoodLevel, MoodMap, TimeOfDay } from '../types/habit';
import { isScheduledOnDate } from '../lib/analytics';
import { SPRING_CALM, SPRING_SNAPPY } from '../lib/motion';
import { ActivityHero } from './ActivityHero';
import { HabitRow } from './HabitRow';

type FilterValue = 'all' | TimeOfDay;

interface TodayViewProps {
  habits: Habit[];
  completions: CompletionMap;
  moods: MoodMap;
  freezes: FreezeMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onSelectDate: (iso: string) => void;
  onToggleHabit: (habitId: string) => void;
  onStepHabit: (habitId: string, delta: number) => void;
  onSetMood: (level: MoodLevel | null) => void;
  onToggleFreeze: (iso: string) => void;
  onOpenDetail: (habitId: string) => void;
  onStartFocus: (habitId: string) => void;
  onNewHabit: () => void;
  onLoadDemo: () => void;
  layoutScope?: string;
}

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'morning', label: 'Утро' },
  { value: 'afternoon', label: 'День' },
  { value: 'evening', label: 'Вечер' },
  { value: 'anytime', label: 'В любое время' },
];

const MOOD_OPTIONS: { level: MoodLevel; label: string; Icon: typeof Smiley; color: string }[] = [
  { level: 1, label: 'Тяжело', Icon: SmileySad, color: '#FF5B57' },
  { level: 2, label: 'Устало', Icon: SmileyBlank, color: '#F59E0B' },
  { level: 3, label: 'Ровно', Icon: SmileyMeh, color: '#939AA8' },
  { level: 4, label: 'Хорошо', Icon: Smiley, color: '#4C9AFF' },
  { level: 5, label: 'Отлично', Icon: SmileyWink, color: '#34D399' },
];

export function TodayView({
  habits,
  completions,
  moods,
  freezes,
  selectedDate,
  todayIso,
  isDark,
  onSelectDate,
  onToggleHabit,
  onStepHabit,
  onSetMood,
  onToggleFreeze,
  onOpenDetail,
  onStartFocus,
  onNewHabit,
  onLoadDemo,
  layoutScope = 'app',
}: TodayViewProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [showUnscheduled, setShowUnscheduled] = useState(false);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const selectedMood = moods[selectedDate] ?? null;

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
    <div className="space-y-4 sm:space-y-5">
      <ActivityHero
        habits={habits}
        completions={completions}
        freezes={freezes}
        selectedDate={selectedDate}
        todayIso={todayIso}
        onSelectDate={onSelectDate}
        onToggleFreeze={onToggleFreeze}
        layoutScope={layoutScope}
      />

      {/* Compact Daily Mood Check-in */}
      <section
        aria-label="Настроение дня"
        className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-4 py-3.5 sm:px-5"
      >
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Как вы себя чувствуете
          </h2>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {selectedMood
              ? `Выбрано: ${MOOD_OPTIONS.find((m) => m.level === selectedMood)?.label}`
              : 'Отметьте состояние для аналитики ритма'}
          </p>
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Уровень настроения">
          {MOOD_OPTIONS.map(({ level, label, Icon, color }) => {
            const active = selectedMood === level;
            return (
              <motion.button
                key={level}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => onSetMood(active ? null : level)}
                aria-pressed={active}
                aria-label={label}
                title={label}
                className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10"
                style={{
                  backgroundColor: active ? `${color}22` : 'var(--bg-subtle)',
                  color: active ? color : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId={`${layoutScope}-mood-ring`}
                    transition={SPRING_SNAPPY}
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{ boxShadow: `inset 0 0 0 1.5px ${color}80` }}
                  />
                )}
                <Icon size={20} weight={active ? 'fill' : 'regular'} />
              </motion.button>
            );
          })}
        </div>
      </section>

      {activeHabits.length === 0 ? (
        <section className="surface-card flex flex-col items-center rounded-[26px] px-6 py-14 text-center">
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
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onNewHabit}
              className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-[14px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              Создать привычку
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onLoadDemo}
              className="hover-surface h-10 rounded-full bg-[var(--bg-subtle)] px-5 text-[14px] font-medium text-[var(--text-primary)]"
            >
              Загрузить демо-данные
            </motion.button>
          </div>
        </section>
      ) : (
        <>
          <section className="surface-card rounded-[26px] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Список на день
              </h2>

              <div
                className="flex flex-wrap items-center gap-1"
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
                      className={`relative rounded-full px-3 py-1 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'text-[var(--bg-canvas)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={`${layoutScope}-filter-pill`}
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-full bg-[var(--text-primary)]"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {filteredScheduled.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={SPRING_CALM}
                  className="rounded-2xl bg-[var(--bg-subtle)]/50 px-5 py-8 text-center"
                >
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
                </motion.div>
              ) : (
                <motion.div
                  key={filter}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-1"
                >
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
                      onStartFocus={onStartFocus}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {unscheduled.length > 0 && (
            <section className="surface-card rounded-[22px] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setShowUnscheduled((v) => !v)}
                aria-expanded={showUnscheduled}
                className="flex w-full items-center justify-between py-1 text-left"
              >
                <span className="text-[13.5px] font-medium text-[var(--text-secondary)]">
                  Не запланированы на этот день ({unscheduled.length})
                </span>
                <motion.span
                  animate={{ rotate: showUnscheduled ? 180 : 0 }}
                  transition={SPRING_SNAPPY}
                  className="text-[var(--text-secondary)]"
                  aria-hidden="true"
                >
                  <CaretDown size={15} weight="bold" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {showUnscheduled && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={SPRING_CALM}
                    className="mt-2 space-y-1 border-t border-[var(--border-hairline)] pt-2"
                  >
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
                        onStartFocus={onStartFocus}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </>
      )}
    </div>
  );
}
