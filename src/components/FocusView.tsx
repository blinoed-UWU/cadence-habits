import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowCounterClockwise, Check, Pause, Play } from '@phosphor-icons/react';
import type { Habit } from '../types/habit';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';
import { SPRING_CALM, SPRING_SNAPPY } from '../lib/motion';
import { playTap, playTimerDone } from '../lib/sound';

interface FocusViewProps {
  habits: Habit[];
  isDark: boolean;
  soundEnabled: boolean;
  initialHabitId: string | null;
  onCompleteSession: (habitId: string | null, minutes: number) => void;
  layoutScope?: string;
}

const PRESET_MINUTES = [5, 15, 25, 45];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusView({
  habits,
  isDark,
  soundEnabled,
  initialHabitId,
  onCompleteSession,
  layoutScope = 'app',
}: FocusViewProps) {
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(
    initialHabitId && activeHabits.some((h) => h.id === initialHabitId)
      ? initialHabitId
      : (activeHabits[0]?.id ?? null)
  );
  const [durationMin, setDurationMin] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (initialHabitId && activeHabits.some((h) => h.id === initialHabitId)) {
      setSelectedHabitId(initialHabitId);
    }
  }, [initialHabitId, activeHabits]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0 && running && !finishedRef.current) {
      finishedRef.current = true;
      setRunning(false);
      playTimerDone(soundEnabled);
      onCompleteSession(selectedHabitId, durationMin);
      const habitName = activeHabits.find((h) => h.id === selectedHabitId)?.name;
      setCompletedBanner(
        habitName
          ? `Сессия ${durationMin} мин засчитана в «${habitName}»`
          : `Отличная сессия фокуса на ${durationMin} мин`
      );
    }
  }, [secondsLeft, running, soundEnabled, onCompleteSession, selectedHabitId, durationMin, activeHabits]);

  const selectPreset = (min: number) => {
    playTap(soundEnabled);
    setRunning(false);
    finishedRef.current = false;
    setCompletedBanner(null);
    setDurationMin(min);
    setSecondsLeft(min * 60);
  };

  const toggleRun = () => {
    playTap(soundEnabled);
    setCompletedBanner(null);
    if (secondsLeft === 0) {
      finishedRef.current = false;
      setSecondsLeft(durationMin * 60);
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    playTap(soundEnabled);
    setRunning(false);
    finishedRef.current = false;
    setCompletedBanner(null);
    setSecondsLeft(durationMin * 60);
  };

  const handleFinishNow = () => {
    const elapsedMin = Math.max(1, Math.round((durationMin * 60 - secondsLeft) / 60) || durationMin);
    setRunning(false);
    finishedRef.current = true;
    onCompleteSession(selectedHabitId, elapsedMin);
    const habitName = activeHabits.find((h) => h.id === selectedHabitId)?.name;
    setCompletedBanner(
      habitName
        ? `Засчитано ${elapsedMin} мин в «${habitName}»`
        : `Сессия завершена (${elapsedMin} мин)`
    );
    setSecondsLeft(durationMin * 60);
  };

  const selectedHabit = activeHabits.find((h) => h.id === selectedHabitId) ?? null;
  const accentColor = selectedHabit ? HABIT_COLORS[selectedHabit.color].swatch : 'var(--accent)';
  const totalSeconds = durationMin * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds));

  const ringSize = 232;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[32px]">
          Фокус
        </h1>
        <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
          Спокойный таймер для глубокой работы — результат автоматически пойдёт в привычку
        </p>
      </div>

      <section className="surface-card flex flex-col items-center rounded-[28px] px-5 py-7 sm:px-8 sm:py-10">
        {/* Duration Presets */}
        <div
          className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] p-1"
          role="tablist"
          aria-label="Длительность сессии"
        >
          {PRESET_MINUTES.map((min) => {
            const active = durationMin === min;
            return (
              <button
                key={min}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectPreset(min)}
                className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${layoutScope}-focus-preset-pill`}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[var(--bg-elevated)] shadow-[0_1px_4px_rgba(0,0,0,0.16)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                  />
                )}
                <span className="tabular-nums relative z-10">{min} мин</span>
              </button>
            );
          })}
        </div>

        {/* Breathing Countdown Ring */}
        <div className="relative my-8 flex items-center justify-center" style={{ width: ringSize, height: ringSize }}>
          <motion.div
            aria-hidden="true"
            animate={
              running
                ? { scale: [1, 1.07, 1], opacity: [0.16, 0.3, 0.16] }
                : { scale: 1, opacity: 0.08 }
            }
            transition={
              running
                ? { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                : SPRING_CALM
            }
            className="pointer-events-none absolute inset-3 rounded-full blur-2xl"
            style={{ backgroundColor: accentColor }}
          />

          <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} className="relative z-10">
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="var(--ring-track)"
              strokeWidth={strokeWidth}
            />
            <motion.circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={accentColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            />
          </svg>

          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
            <span className="tabular-nums text-[52px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)]">
              {formatClock(secondsLeft)}
            </span>
            <span className="mt-2.5 max-w-[160px] truncate text-[13px] text-[var(--text-secondary)]">
              {running
                ? 'Дышите спокойно'
                : selectedHabit
                  ? selectedHabit.name
                  : 'Свободный фокус'}
            </span>
          </div>
        </div>

        {/* Primary Controls */}
        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={handleReset}
            aria-label="Сбросить таймер"
            className="hover-surface flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowCounterClockwise size={19} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={toggleRun}
            className="flex h-12 min-w-[148px] items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(76,154,255,0.28)]"
            style={{ backgroundColor: accentColor }}
          >
            {running ? (
              <>
                <Pause size={18} weight="fill" aria-hidden="true" />
                Пауза
              </>
            ) : (
              <>
                <Play size={18} weight="fill" aria-hidden="true" />
                {secondsLeft < totalSeconds && secondsLeft > 0 ? 'Продолжить' : 'Начать'}
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={handleFinishNow}
            aria-label="Засчитать сессию сейчас"
            title="Засчитать сейчас"
            className="hover-surface flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--success-text)]"
          >
            <Check size={20} weight="bold" />
          </motion.button>
        </div>

        <AnimatePresence>
          {completedBanner && (
            <motion.p
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={SPRING_CALM}
              className="mt-5 rounded-full bg-[var(--success)]/12 px-4 py-1.5 text-[13px] font-medium text-[var(--success-text)]"
              role="status"
            >
              {completedBanner}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Habit link picker */}
        <div className="mt-8 w-full border-t border-[var(--border-hairline)] pt-5">
          <p className="mb-3 text-center text-[12.5px] font-medium text-[var(--text-secondary)]">
            Засчитать сессию в привычку
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                playTap(soundEnabled);
                setSelectedHabitId(null);
              }}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                selectedHabitId === null
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Без привязки
            </motion.button>
            {activeHabits.map((habit) => {
              const Icon = HABIT_ICON_COMPONENTS[habit.icon];
              const color = HABIT_COLORS[habit.color];
              const active = selectedHabitId === habit.id;
              return (
                <motion.button
                  key={habit.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    playTap(soundEnabled);
                    setSelectedHabitId(habit.id);
                  }}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                    active
                      ? 'text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: color.swatch }
                      : {
                          color: isDark ? color.darkInk : color.ink,
                        }
                  }
                >
                  <Icon size={14} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>{habit.name}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
