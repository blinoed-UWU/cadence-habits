import { Check, Fire, Minus, Plus, ShieldCheck } from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit } from '../types/habit';
import {
  getCurrentStreak,
  getHabitProgressRatio,
  getHabitTarget,
  getHabitValue,
  isHabitCompletedOnDate,
} from '../lib/analytics';
import { formatScheduleLabelRu } from '../lib/dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';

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
}: HabitRowProps) {
  const Icon = HABIT_ICON_COMPONENTS[habit.icon];
  const color = HABIT_COLORS[habit.color];
  const target = getHabitTarget(habit);
  const value = getHabitValue(completions, habit.id, selectedDate);
  const completed = isHabitCompletedOnDate(habit, completions, selectedDate);
  const ratio = getHabitProgressRatio(habit, completions, selectedDate);
  const streak = getCurrentStreak(habit, completions, todayIso, 365, freezes);
  const counterStep = target >= 20 ? 5 : 1;

  const accentInk = isDark ? color.darkInk : color.ink;
  const softBg = isDark ? color.darkSoftBg : color.softBg;

  return (
    <article
      className={`card flex min-h-[68px] items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors ${
        completed ? 'opacity-75' : ''
      }`}
    >
      {/* Large thumb-friendly check button (44x44+ target) */}
      <button
        type="button"
        onClick={() => onToggle(habit.id)}
        aria-pressed={completed}
        aria-label={
          completed
            ? `Снять отметку с «${habit.name}»`
            : `Отметить «${habit.name}» выполненной`
        }
        className="check-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        style={{
          backgroundColor: completed ? color.swatch : 'transparent',
          border: completed ? `2px solid ${color.swatch}` : '2px solid var(--border-strong)',
        }}
      >
        {completed ? (
          habit.kind === 'quit' ? (
            <ShieldCheck key="quit-done" size={20} weight="fill" className="check-bounce text-white" />
          ) : (
            <Check key="done" size={19} weight="bold" className="check-bounce text-white" />
          )
        ) : habit.kind === 'quit' ? (
          <ShieldCheck size={19} weight="duotone" style={{ color: accentInk }} />
        ) : habit.kind === 'counter' && value > 0 ? (
          <span className="tabular-nums text-[11px] font-semibold" style={{ color: accentInk }}>
            {Math.round(ratio * 100)}%
          </span>
        ) : null}
      </button>

      {/* Center info — opens detail sheet */}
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
          <Icon size={18} />
        </span>

        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-[15.5px] font-medium leading-snug ${
              completed ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'
            }`}
          >
            {habit.name}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-[var(--text-secondary)]">
            {habit.kind === 'counter' ? (
              <span className="tabular-nums">
                {value} / {target} {habit.unit || 'раз'}
              </span>
            ) : habit.kind === 'quit' ? (
              <span className="inline-flex items-center gap-1">
                <span style={{ color: completed ? '#30D158' : accentInk }}>
                  {completed ? 'Чистый день' : 'Отказ'}
                </span>
                <span>· {formatScheduleLabelRu(habit.scheduleDays)}</span>
              </span>
            ) : (
              <span>{formatScheduleLabelRu(habit.scheduleDays)}</span>
            )}
          </p>
        </div>
      </button>

      {/* Right: streak or counter stepper */}
      <div className="flex shrink-0 items-center gap-2.5">
        {habit.kind === 'counter' ? (
          <div className="flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => onStep(habit.id, -counterStep)}
              disabled={value <= 0}
              aria-label={`Уменьшить «${habit.name}»`}
              className="pressable flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-primary)] disabled:opacity-30"
            >
              <Minus size={14} weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => onStep(habit.id, counterStep)}
              aria-label={`Увеличить «${habit.name}»`}
              className="pressable flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border)]"
            >
              <Plus size={14} weight="bold" />
            </button>
          </div>
        ) : streak > 0 ? (
          <span
            className="tabular-nums flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)]"
            title="Текущая серия"
          >
            <Fire size={14} weight="fill" className="text-[#F59E0B]" aria-hidden="true" />
            {streak}
          </span>
        ) : null}
      </div>
    </article>
  );
}
