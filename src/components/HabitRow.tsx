import { AnimatePresence, motion } from 'motion/react';
import { Fire, Minus, Plus, Timer } from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit } from '../types/habit';
import {
  getCurrentStreak,
  getHabitProgressRatio,
  getHabitTarget,
  getHabitValue,
  isHabitCompletedOnDate,
  isScheduledOnDate,
} from '../lib/analytics';
import { formatScheduleLabelRu, getLastNDays } from '../lib/dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS, TIME_OF_DAY_LABELS } from '../lib/theme';
import { SPRING_LIQUID, SPRING_TACTILE } from '../lib/motion';

interface HabitRowProps {
  habit: Habit;
  completions: CompletionMap;
  freezes: FreezeMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onToggle: (habitId: string) => void;
  onStep: (habitId: string, delta: number) => void;
  onOpenDetail: (habitId: string) => void;
  onStartFocus: (habitId: string) => void;
}

export function HabitRow({
  habit,
  completions,
  freezes,
  selectedDate,
  todayIso,
  isDark,
  onToggle,
  onStep,
  onOpenDetail,
  onStartFocus,
}: HabitRowProps) {
  const Icon = HABIT_ICON_COMPONENTS[habit.icon];
  const color = HABIT_COLORS[habit.color];
  const target = getHabitTarget(habit);
  const value = getHabitValue(completions, habit.id, selectedDate);
  const completed = isHabitCompletedOnDate(habit, completions, selectedDate);
  const ratio = getHabitProgressRatio(habit, completions, selectedDate);
  const streak = getCurrentStreak(habit, completions, todayIso, 365, freezes);
  const recentDays = getLastNDays(selectedDate, 7);

  const ringSize = 36;
  const ringStroke = 3;
  const ringR = (ringSize - ringStroke) / 2;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - ratio);

  const accentInk = isDark ? color.darkInk : color.ink;
  const softBg = isDark ? color.darkSoftBg : color.softBg;
  const counterStep = target >= 20 ? 5 : 1;

  return (
    <motion.article
      layout="position"
      transition={SPRING_LIQUID}
      className={`group flex items-center gap-3 rounded-[20px] px-3 py-3 transition-colors duration-200 sm:gap-4 sm:px-4 sm:py-3.5 ${
        completed ? 'bg-[var(--bg-subtle)]/70' : 'bg-transparent'
      } hover:bg-[var(--bg-subtle)]/90`}
    >
      {/* Left: Animated elastic Liquid Glass completion ring button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.84 }}
        animate={completed ? { scale: [1, 1.14, 1] } : { scale: 1 }}
        transition={SPRING_TACTILE}
        onClick={() => onToggle(habit.id)}
        aria-pressed={completed}
        aria-label={
          completed
            ? `Снять отметку с «${habit.name}»`
            : `Отметить «${habit.name}» выполненной`
        }
        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        {/* Calm dual expanding refractive halo on completion */}
        <AnimatePresence>
          {completed && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.6, scale: 0.72 }}
              animate={{ opacity: 0, scale: 1.7 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-1 rounded-full"
              style={{ border: `2px solid ${color.swatch}` }}
            />
          )}
        </AnimatePresence>

        <svg
          width={ringSize}
          height={ringSize}
          viewBox={`0 0 ${ringSize} ${ringSize}`}
          aria-hidden="true"
        >
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={ringR}
            fill={completed ? color.swatch : 'transparent'}
            stroke={completed ? color.swatch : 'var(--border-strong)'}
            strokeWidth={ringStroke}
            style={{ transition: 'fill 180ms ease, stroke 180ms ease' }}
          />
          {!completed && ratio > 0 && (
            <motion.circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringR}
              fill="none"
              stroke={color.swatch}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={ringC}
              animate={{ strokeDashoffset: ringOffset }}
              transition={{ duration: 0.38, ease: [0.23, 1, 0.32, 1] }}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            />
          )}
        </svg>

        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {completed ? (
              <motion.svg
                key="check"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18 }}
              >
                <motion.path
                  d="M3.5 8.5L6.5 11.5L12.5 4.5"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                />
              </motion.svg>
            ) : habit.kind === 'counter' && value > 0 ? (
              <motion.span
                key="pct"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="tabular-nums text-[10px] font-semibold"
                style={{ color: accentInk }}
              >
                {Math.round(ratio * 100)}%
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
      </motion.button>

      {/* Center: Clickable body opens detail sheet */}
      <button
        type="button"
        onClick={() => onOpenDetail(habit.id)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:flex"
          style={{ backgroundColor: softBg, color: accentInk }}
          aria-hidden="true"
        >
          <Icon size={18} weight="regular" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`truncate text-[15px] font-medium tracking-[-0.01em] transition-colors ${
                completed
                  ? 'text-[var(--text-secondary)] line-through decoration-[var(--text-tertiary)]/60'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {habit.name}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[12.5px] text-[var(--text-secondary)]">
            {habit.kind === 'counter' ? (
              <span className="tabular-nums">
                {value} из {target} {habit.unit || 'раз'}
              </span>
            ) : (
              <span>{TIME_OF_DAY_LABELS[habit.timeOfDay]}</span>
            )}
            <span className={habit.kind === 'counter' ? 'hidden sm:inline' : ''}>
              <span className="mx-1.5 opacity-45">/</span>
              <span>{formatScheduleLabelRu(habit.scheduleDays)}</span>
            </span>
          </p>
        </div>
      </button>

      {/* Right: 7-day dots + Streak + Quick Focus + Counter controls */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
        {/* Inline 7-day micro dots (desktop) */}
        <div
          className="hidden items-center gap-1 md:flex"
          aria-hidden="true"
          title="Последние 7 дней"
        >
          {recentDays.map((iso) => {
            const done = isHabitCompletedOnDate(habit, completions, iso);
            const partial = !done && getHabitProgressRatio(habit, completions, iso) > 0;
            const scheduled = isScheduledOnDate(habit, iso);
            return (
              <span
                key={iso}
                className="h-2 w-2 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: done
                    ? color.swatch
                    : partial
                      ? softBg
                      : scheduled
                        ? 'var(--ring-track)'
                        : 'transparent',
                  border: partial
                    ? `1px solid ${color.swatch}`
                    : !scheduled && !done
                      ? '1px dashed var(--border-strong)'
                      : 'none',
                }}
              />
            );
          })}
        </div>

        {/* Streak */}
        <span
          className={`tabular-nums hidden min-w-[40px] items-center justify-end gap-1 text-[13px] font-medium sm:flex ${
            streak > 0 ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
          }`}
          title="Текущая серия"
        >
          <Fire
            size={14}
            weight="fill"
            className={streak > 0 ? 'text-[#F59E0B]' : 'text-[var(--text-tertiary)]/55'}
            aria-hidden="true"
          />
          {streak}
        </span>

        {/* Quick Focus timer trigger */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => onStartFocus(habit.id)}
          aria-label={`Запустить фокус-таймер для «${habit.name}»`}
          title="Запустить фокус-таймер"
          className="hover-surface hidden h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:text-[var(--accent)] sm:flex"
        >
          <Timer size={16} />
        </motion.button>

        {/* Counter +/- controls */}
        {habit.kind === 'counter' && (
          <div className="flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-0.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => onStep(habit.id, -counterStep)}
              disabled={value <= 0}
              aria-label={`Уменьшить «${habit.name}» на ${counterStep}`}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35"
            >
              <Minus size={13} weight="bold" />
            </motion.button>
            <motion.span
              key={value}
              initial={{ scale: 1.18, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_TACTILE}
              className="tabular-nums min-w-[26px] text-center text-[12.5px] font-semibold text-[var(--text-primary)]"
            >
              {value}
            </motion.span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => onStep(habit.id, counterStep)}
              aria-label={`Увеличить «${habit.name}» на ${counterStep}`}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Plus size={13} weight="bold" />
            </motion.button>
          </div>
        )}
      </div>
    </motion.article>
  );
}
