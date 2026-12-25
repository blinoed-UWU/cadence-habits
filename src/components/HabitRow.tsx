import { Check, Minus, Plus, ShieldCheck } from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit } from '../types/habit';
import {
  getCurrentStreak,
  getHabitProgressRatio,
  getHabitTarget,
  getHabitValue,
  isHabitCompletedOnDate,
} from '../lib/analytics';
import { formatScheduleLabelRu } from '../lib/dates';
import { HABIT_COLORS } from '../lib/theme';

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
  const color = HABIT_COLORS[habit.color];
  const target = getHabitTarget(habit);
  const value = getHabitValue(completions, habit.id, selectedDate);
  const completed = isHabitCompletedOnDate(habit, completions, selectedDate);
  const ratio = getHabitProgressRatio(habit, completions, selectedDate);
  const streak = getCurrentStreak(habit, completions, todayIso, 365, freezes);
  const counterStep = target >= 20 ? 5 : 1;
  const accentInk = isDark ? color.darkInk : color.ink;

  return (
    <div
      className={`group flex min-h-[60px] items-center gap-3 px-3 py-2 transition-colors hover:bg-[var(--bg-hover)] sm:px-4 ${
        completed ? 'opacity-70' : ''
      }`}
    >
      {/* 44x44 accessible hit area around a crisp 28x28 mechanical checkbox */}
      <button
        type="button"
        onClick={() => onToggle(habit.id)}
        aria-pressed={completed}
        aria-label={
          completed
            ? `Снять отметку с «${habit.name}»`
            : `Отметить «${habit.name}» выполненной`
        }
        className="check-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px]"
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-[8px] border transition-colors"
          style={{
            backgroundColor: completed ? color.swatch : 'transparent',
            borderColor: completed
              ? color.swatch
              : habit.kind === 'quit'
                ? color.swatch
                : 'var(--border-strong)',
          }}
        >
          {completed ? (
            habit.kind === 'quit' ? (
              <ShieldCheck key="quit-done" size={16} weight="fill" className="check-enter text-[#10100F]" />
            ) : (
              <Check key="done" size={15} weight="bold" className="check-enter text-[#10100F]" />
            )
          ) : habit.kind === 'quit' ? (
            <ShieldCheck size={15} weight="regular" style={{ color: accentInk }} />
          ) : null}
        </span>
      </button>

      {/* Main row content — opens detail sheet */}
      <button
        type="button"
        onClick={() => onOpenDetail(habit.id)}
        className="flex min-w-0 flex-1 flex-col items-start text-left"
      >
        <div className="flex w-full min-w-0 items-center gap-2">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: color.swatch }}
            aria-hidden="true"
          />
          <span
            className={`truncate text-[14.5px] font-medium leading-snug ${
              completed ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'
            }`}
          >
            {habit.name}
          </span>
        </div>

        <div className="mt-1 flex w-full min-w-0 items-center gap-2.5 pl-3.5 text-[12px] text-[var(--text-tertiary)]">
          {habit.kind === 'counter' ? (
            <>
              <span className="font-mono shrink-0 text-[11.5px] text-[var(--text-secondary)]">
                {value}/{target} {habit.unit || 'раз'}
              </span>
              <span className="h-1 w-20 max-w-[100px] overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                <span
                  className="block h-full origin-left rounded-[2px] transition-[transform] duration-200 ease-out"
                  style={{
                    transform: `scaleX(${ratio})`,
                    backgroundColor: color.swatch,
                  }}
                />
              </span>
            </>
          ) : habit.kind === 'quit' ? (
            <span className="truncate">
              <span style={{ color: completed ? 'var(--success)' : accentInk }}>
                {completed ? 'Чистый день' : 'Отказ'}
              </span>
              <span> / {formatScheduleLabelRu(habit.scheduleDays)}</span>
            </span>
          ) : (
            <span className="truncate">{formatScheduleLabelRu(habit.scheduleDays)}</span>
          )}
        </div>
      </button>

      {/* Right column: counter stepper or quiet aligned mono streak */}
      <div className="flex shrink-0 items-center gap-2">
        {habit.kind === 'counter' ? (
          <div className="flex items-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)]">
            <button
              type="button"
              onClick={() => onStep(habit.id, -counterStep)}
              disabled={value <= 0}
              aria-label={`Уменьшить «${habit.name}»`}
              className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-l-[7px] text-[var(--text-secondary)] disabled:opacity-30"
            >
              <Minus size={13} weight="bold" />
            </button>
            <span className="h-4 w-px bg-[var(--border)]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onStep(habit.id, counterStep)}
              aria-label={`Увеличить «${habit.name}»`}
              className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-r-[7px] text-[var(--text-primary)]"
            >
              <Plus size={13} weight="bold" />
            </button>
          </div>
        ) : streak > 0 ? (
          <span
            className="font-mono min-w-[48px] text-right text-[11.5px] text-[var(--text-secondary)]"
            title="Текущая серия"
          >
            {streak} дн.
          </span>
        ) : null}
      </div>
    </div>
  );
}
