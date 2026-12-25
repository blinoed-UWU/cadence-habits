import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle,
  Pause,
  Play,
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
  const progressRatio = total > 0 ? Math.min(1, index / total) : 1;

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
      <div className="modal-enter card-elevated relative z-10 w-full max-w-[440px] overflow-hidden rounded-[16px]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <p className="font-mono text-[11px] text-[var(--text-tertiary)]">
              {finished ? 'Готово' : `Шаг ${index + 1} / ${total}`}
            </p>
            <h2 className="text-[16px] font-medium">Фокус-цепочка</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="h-[3px] w-full bg-[var(--ring-track)]">
          <div
            className="h-full origin-left bg-[var(--accent)] transition-[transform] duration-300 ease-out"
            style={{ transform: `scaleX(${finished ? 1 : progressRatio})` }}
          />
        </div>

        {finished ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <CheckCircle size={40} weight="fill" className="text-[var(--success)]" />
            <h3 className="mt-4 text-[20px] font-medium">Цепочка пройдена</h3>
            <p className="font-mono mt-1.5 text-[13px] text-[var(--text-secondary)]">
              Закрыто {completedCount} из {total}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="pressable mt-6 h-10 min-w-[160px] rounded-[8px] bg-[var(--text-primary)] px-6 text-[14px] font-medium text-[var(--bg-canvas)]"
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
                    className="flex h-14 w-14 items-center justify-center rounded-[12px]"
                    style={{ backgroundColor: softBg, color: ink }}
                  >
                    {current.kind === 'quit' ? <ShieldCheck size={28} /> : <Icon size={28} />}
                  </span>

                  <h3 className="mt-4 text-[22px] font-medium tracking-[-0.015em]">
                    {current.name}
                  </h3>

                  <p className="mt-1.5 max-w-[32ch] text-[14px] text-[var(--text-secondary)]">
                    {current.description
                      ? current.description
                      : current.kind === 'quit'
                        ? 'Подтвердите чистый день без срыва'
                        : current.kind === 'counter'
                          ? `Цель: ${target} ${current.unit || 'раз'}`
                          : 'Короткий спокойный шаг прямо сейчас'}
                  </p>

                  <button
                    type="button"
                    onClick={toggleQuickTimer}
                    className={`pressable mt-5 flex h-9 items-center gap-2 rounded-[8px] border px-3.5 text-[13px] ${
                      timerActive
                        ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {timerActive ? (
                      <Pause size={14} weight="fill" />
                    ) : secondsLeft < QUICK_TIMER_SECONDS && secondsLeft > 0 ? (
                      <Play size={14} weight="fill" />
                    ) : (
                      <Timer size={14} />
                    )}
                    <span className="font-mono text-[12px]">
                      {timerActive
                        ? formatQuickTimer(secondsLeft)
                        : secondsLeft === 0
                          ? '02:00 готово'
                          : secondsLeft < QUICK_TIMER_SECONDS
                            ? `Пауза ${formatQuickTimer(secondsLeft)}`
                            : 'Старт 02:00'}
                    </span>
                  </button>
                </div>

                <div className="mt-7 flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="pressable hover-bg flex h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-4 text-[13.5px] font-medium text-[var(--text-secondary)]"
                  >
                    <SkipForward size={15} />
                    Пропустить
                  </button>
                  <button
                    type="button"
                    onClick={handleDone}
                    className="pressable flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-5 text-[14px] font-medium text-[#10100F]"
                    style={{ backgroundColor: color.swatch }}
                  >
                    <Check size={16} weight="bold" />
                    <span>{current.kind === 'quit' ? 'Чистый день' : 'Выполнено'}</span>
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
