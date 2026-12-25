import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle,
  Play,
  Pause,
  ShieldCheck,
  SkipForward,
  Timer,
  X,
} from '@phosphor-icons/react';
import type { Habit } from '../types/habit';
import { getHabitTarget } from '../lib/analytics';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';
import { playCelebration, playComplete, playTap } from '../lib/sound';

interface RoutineRunnerModalProps {
  open: boolean;
  habits: Habit[];
  isDark: boolean;
  soundEnabled: boolean;
  onCompleteHabit: (habitId: string) => void;
  onClose: () => void;
}

const QUICK_TIMER_SECONDS = 120;

function formatQuickTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RoutineRunnerModal({
  open,
  habits,
  isDark,
  soundEnabled,
  onCompleteHabit,
  onClose,
}: RoutineRunnerModalProps) {
  const [queue, setQueue] = useState<Habit[]>([]);
  const [index, setIndex] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QUICK_TIMER_SECONDS);

  useEffect(() => {
    if (!open) {
      setTimerActive(false);
      return;
    }
    setQueue(habits);
    setIndex(0);
    setCompletedCount(0);
    setTimerActive(false);
    setSecondsLeft(QUICK_TIMER_SECONDS);
    // Snapshot queue when modal opens so checking off a habit doesn't shift the array mid-flow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!timerActive || !open) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerActive(false);
          playComplete(soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, open, soundEnabled]);

  if (!open) return null;

  const total = queue.length;
  const finished = index >= total;
  const current = finished ? null : queue[index];
  const progressPct = total > 0 ? Math.min(100, Math.round((index / total) * 100)) : 100;

  const advance = (didComplete: boolean) => {
    setTimerActive(false);
    setSecondsLeft(QUICK_TIMER_SECONDS);
    const nextCompleted = didComplete ? completedCount + 1 : completedCount;
    setCompletedCount(nextCompleted);
    const nextIdx = index + 1;
    setIndex(nextIdx);
    if (nextIdx >= total) {
      playCelebration(soundEnabled);
    }
  };

  const handleDone = () => {
    if (!current) return;
    onCompleteHabit(current.id);
    advance(true);
  };

  const handleSkip = () => {
    playTap(soundEnabled);
    advance(false);
  };

  const toggleQuickTimer = () => {
    playTap(soundEnabled);
    if (secondsLeft === 0) setSecondsLeft(QUICK_TIMER_SECONDS);
    setTimerActive((v) => !v);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Цепочка привычек"
    >
      <div className="backdrop-enter fixed inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div className="modal-enter card-elevated relative z-10 w-full max-w-[440px] overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div>
            <p className="text-[12px] font-medium text-[var(--text-secondary)]">
              {finished ? 'Цепочка завершена' : `Шаг ${index + 1} из ${total}`}
            </p>
            <h2 className="text-[16.5px] font-semibold">Фокус-цепочка</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)]"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-[var(--ring-track)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
            style={{ width: `${finished ? 100 : progressPct}%` }}
          />
        </div>

        {/* Body */}
        {finished ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success)]">
              <CheckCircle size={32} weight="fill" />
            </span>
            <h3 className="mt-4 text-[21px] font-semibold tracking-[-0.02em]">Отличная работа</h3>
            <p className="tabular-nums mt-1.5 text-[14.5px] text-[var(--text-secondary)]">
              Закрыто привычек: {completedCount} из {total}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="pressable mt-6 h-11 min-w-[160px] rounded-full bg-[var(--accent)] px-6 text-[14.5px] font-semibold text-white"
            >
              Готово
            </button>
          </div>
        ) : current ? (
          (() => {
            const Icon = HABIT_ICON_COMPONENTS[current.icon];
            const color = HABIT_COLORS[current.color];
            const ink = isDark ? color.darkInk : color.ink;
            const softBg = isDark ? color.darkSoftBg : color.softBg;
            const target = getHabitTarget(current);

            return (
              <div className="px-6 py-7">
                <div className="flex flex-col items-center text-center">
                  <span
                    className="flex h-16 w-16 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: softBg, color: ink }}
                  >
                    {current.kind === 'quit' ? (
                      <ShieldCheck size={32} weight="duotone" />
                    ) : (
                      <Icon size={32} weight="duotone" />
                    )}
                  </span>

                  <h3 className="mt-4 text-[22px] font-semibold tracking-[-0.025em]">
                    {current.name}
                  </h3>

                  <p className="mt-1.5 max-w-[300px] text-[14px] text-[var(--text-secondary)]">
                    {current.description
                      ? current.description
                      : current.kind === 'quit'
                        ? 'Подтвердите чистый день без срыва'
                        : current.kind === 'counter'
                          ? `Цель: ${target} ${current.unit || 'раз'}`
                          : 'Сделайте короткий спокойный шаг сейчас'}
                  </p>

                  {/* Optional 2-min quick timer */}
                  <button
                    type="button"
                    onClick={toggleQuickTimer}
                    className={`pressable mt-5 flex items-center gap-2 rounded-full border px-4 py-1.5 text-[13px] font-medium ${
                      timerActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {timerActive ? (
                      <Pause size={14} weight="fill" />
                    ) : secondsLeft < QUICK_TIMER_SECONDS && secondsLeft > 0 ? (
                      <Play size={14} weight="fill" />
                    ) : (
                      <Timer size={14} weight="bold" />
                    )}
                    <span className="tabular-nums">
                      {timerActive
                        ? formatQuickTimer(secondsLeft)
                        : secondsLeft === 0
                          ? '2 мин пройдено'
                          : secondsLeft < QUICK_TIMER_SECONDS
                            ? `Пауза · ${formatQuickTimer(secondsLeft)}`
                            : 'Быстрый старт 2:00'}
                    </span>
                  </button>
                </div>

                <div className="mt-7 flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="pressable hover-bg flex h-12 items-center justify-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-5 text-[14px] font-medium text-[var(--text-secondary)]"
                  >
                    <SkipForward size={16} weight="bold" />
                    Пропустить
                  </button>
                  <button
                    type="button"
                    onClick={handleDone}
                    className="pressable flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-5 text-[14.5px] font-semibold text-white"
                    style={{ backgroundColor: color.swatch }}
                  >
                    <Check size={17} weight="bold" />
                    {current.kind === 'quit' ? 'Чистый день →' : 'Выполнено →'}
                  </button>
                </div>
              </div>
            );
          })()
        ) : null}
      </div>
    </div>
  );
}
