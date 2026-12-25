import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  CloudRain,
  Coffee,
  Pause,
  Planet,
  Play,
  SpeakerSlash,
  WaveSine,
} from '@phosphor-icons/react';
import type { Habit } from '../types/habit';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';
import { playTap, playTimerDone } from '../lib/sound';
import { AMBIENT_OPTIONS, setAmbientMode, stopAmbient, type AmbientMode } from '../lib/ambient';

interface FocusViewProps {
  habits: Habit[];
  isDark: boolean;
  soundEnabled: boolean;
  todayFocusMinutes: number;
  onCompleteSession: (habitId: string | null, minutes: number) => void;
}

const PRESET_MINUTES = [5, 15, 25, 45];
const AMBIENT_ICONS = {
  off: SpeakerSlash,
  rain: CloudRain,
  white: WaveSine,
  drone: Planet,
};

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
  todayFocusMinutes,
  onCompleteSession,
}: FocusViewProps) {
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(
    activeHabits[0]?.id ?? null
  );
  const [durationMin, setDurationMin] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [completedMsg, setCompletedMsg] = useState<string | null>(null);
  const [ambient, setAmbient] = useState<AmbientMode>('off');
  const finishedRef = useRef(false);

  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, []);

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
      stopAmbient();
      playTimerDone(soundEnabled);
      if (isBreak) {
        setCompletedMsg('Перерыв окончен — можно продолжать');
        setIsBreak(false);
      } else {
        onCompleteSession(selectedHabitId, durationMin);
        setCompletedMsg(`Сессия ${durationMin} мин завершена`);
      }
    }
  }, [secondsLeft, running, isBreak, soundEnabled, onCompleteSession, selectedHabitId, durationMin]);

  const handleSelectAmbient = (mode: AmbientMode) => {
    playTap(soundEnabled);
    setAmbient(mode);
    setAmbientMode(mode);
  };

  const selectPreset = (min: number) => {
    playTap(soundEnabled);
    setRunning(false);
    setIsBreak(false);
    finishedRef.current = false;
    setCompletedMsg(null);
    setDurationMin(min);
    setSecondsLeft(min * 60);
  };

  const startBreak = () => {
    playTap(soundEnabled);
    finishedRef.current = false;
    setCompletedMsg(null);
    setIsBreak(true);
    setDurationMin(5);
    setSecondsLeft(5 * 60);
    setRunning(true);
    if (ambient !== 'off') setAmbientMode(ambient);
  };

  const toggleRun = () => {
    playTap(soundEnabled);
    setCompletedMsg(null);
    if (secondsLeft === 0) {
      finishedRef.current = false;
      setSecondsLeft(durationMin * 60);
    }
    setRunning((r) => {
      const next = !r;
      if (next && ambient !== 'off') {
        setAmbientMode(ambient);
      } else if (!next) {
        stopAmbient();
      }
      return next;
    });
  };

  const handleReset = () => {
    playTap(soundEnabled);
    setRunning(false);
    setIsBreak(false);
    stopAmbient();
    finishedRef.current = false;
    setCompletedMsg(null);
    setSecondsLeft(durationMin * 60);
  };

  const handleFinishNow = () => {
    const elapsedMin = Math.max(1, Math.round((durationMin * 60 - secondsLeft) / 60) || durationMin);
    setRunning(false);
    stopAmbient();
    finishedRef.current = true;
    if (!isBreak) {
      onCompleteSession(selectedHabitId, elapsedMin);
      setCompletedMsg(`Засчитано ${elapsedMin} мин`);
    } else {
      setCompletedMsg('Перерыв завершён');
      setIsBreak(false);
    }
    setSecondsLeft(durationMin * 60);
  };

  const selectedHabit = activeHabits.find((h) => h.id === selectedHabitId) ?? null;
  const accentColor = selectedHabit ? HABIT_COLORS[selectedHabit.color].swatch : 'var(--accent)';
  const totalSeconds = durationMin * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds));

  const ringSize = 220;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="view-enter space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Фокус</h1>
          <p className="mt-0.5 text-[14px] text-[var(--text-secondary)]">
            Таймер для спокойной работы с автозачётом и фоновым звуком
          </p>
        </div>
        {todayFocusMinutes > 0 && (
          <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[12.5px] font-semibold text-[var(--accent)]">
            Сегодня: {todayFocusMinutes} мин
          </span>
        )}
      </div>

      <section className="card flex flex-col items-center rounded-2xl px-5 py-7 sm:py-10">
        {/* Presets */}
        <div
          className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1"
          role="tablist"
          aria-label="Длительность"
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
                className={`pressable tabular-nums rounded-full px-3.5 py-1.5 text-[13px] font-medium ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] ring-1 ring-[var(--border)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {min} мин
              </button>
            );
          })}
        </div>

        {/* Countdown Ring */}
        <div
          className="relative my-8 flex items-center justify-center"
          style={{ width: ringSize, height: ringSize }}
        >
          <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="var(--ring-track)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={accentColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
              className="ring-progress"
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular-nums text-[48px] font-semibold leading-none tracking-[-0.04em]">
              {formatClock(secondsLeft)}
            </span>
            <span className="mt-2 max-w-[155px] truncate text-[13px] text-[var(--text-secondary)]">
              {isBreak ? 'Перерыв' : selectedHabit ? selectedHabit.name : 'Без привязки'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            aria-label="Сбросить"
            className="pressable hover-bg flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
          >
            <ArrowCounterClockwise size={19} />
          </button>

          <button
            type="button"
            onClick={toggleRun}
            className="pressable flex h-12 min-w-[144px] items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-white"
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
                {secondsLeft < totalSeconds && secondsLeft > 0 ? 'Дальше' : 'Начать'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleFinishNow}
            aria-label="Засчитать сейчас"
            title="Засчитать сейчас"
            className="pressable hover-bg flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--success)]"
          >
            <Check size={20} weight="bold" />
          </button>
        </div>

        {completedMsg && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <p
              role="status"
              className="rounded-full bg-[var(--success-soft)] px-4 py-1.5 text-[13px] font-medium text-[var(--success)]"
            >
              {completedMsg}
            </p>
            {!isBreak && (
              <button
                type="button"
                onClick={startBreak}
                className="pressable flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--text-primary)]"
              >
                <Coffee size={14} weight="bold" aria-hidden="true" />
                <span>Перерыв 5 мин</span>
              </button>
            )}
          </div>
        )}

        {/* Ambient Soundscape Selector */}
        <div className="mt-7 w-full border-t border-[var(--border)] pt-5">
          <p className="mb-2.5 text-center text-[12.5px] text-[var(--text-secondary)]">
            Фоновый звук
          </p>
          <div className="flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label="Фоновый звук">
            {AMBIENT_OPTIONS.map((opt) => {
              const Icon = AMBIENT_ICONS[opt.id];
              const active = ambient === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectAmbient(opt.id)}
                  className={`pressable flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium ${
                    active
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover-bg'
                  }`}
                >
                  <Icon size={14} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Linked Habit */}
        {activeHabits.length > 0 && (
          <div className="mt-5 w-full border-t border-[var(--border)] pt-5">
            <p className="mb-3 text-center text-[12.5px] text-[var(--text-secondary)]">
              Привязать к привычке
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedHabitId(null)}
                className={`pressable rounded-full px-3 py-1.5 text-[13px] font-medium ${
                  selectedHabitId === null
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                Без привязки
              </button>
              {activeHabits.map((h) => {
                const Icon = HABIT_ICON_COMPONENTS[h.icon];
                const color = HABIT_COLORS[h.color];
                const active = selectedHabitId === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHabitId(h.id)}
                    className="pressable flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium"
                    style={
                      active
                        ? { backgroundColor: color.swatch, color: '#fff' }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            color: isDark ? color.darkInk : color.ink,
                          }
                    }
                  >
                    <Icon size={14} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                    <span>{h.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
