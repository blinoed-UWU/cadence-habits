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
import { HABIT_COLORS } from '../lib/theme';
import { playTap, playTimerDone } from '../lib/sound';
import { AMBIENT_OPTIONS, setAmbientMode, stopAmbient, type AmbientMode } from '../lib/ambient';
import { ChronometerDial } from './ChronometerDial';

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
        setCompletedMsg('Перерыв завершён — можно возвращаться к работе');
        setIsBreak(false);
      } else {
        onCompleteSession(selectedHabitId, durationMin);
        setCompletedMsg(`Сессия ${durationMin} мин записана`);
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
      if (next && ambient !== 'off') setAmbientMode(ambient);
      else if (!next) stopAmbient();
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

  return (
    <div className="view-enter space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em] md:text-[32px]">
            Фокус
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Спокойный таймер с автозачётом времени в выбранную привычку
          </p>
        </div>
        <span className="font-mono rounded-[8px] border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)]">
          Сегодня {todayFocusMinutes} мин
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* Main Calibrated Chronometer Panel */}
        <section className="card flex flex-col items-center rounded-[12px] px-6 py-8 sm:py-10">
          {/* Duration Segmented Control */}
          <div
            className="inline-grid grid-cols-4 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] p-1"
            role="tablist"
            aria-label="Длительность"
          >
            {PRESET_MINUTES.map((min) => {
              const active = durationMin === min && !isBreak;
              return (
                <button
                  key={min}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectPreset(min)}
                  className={`pressable font-mono h-8 rounded-[6px] px-3.5 text-[12px] ${
                    active
                      ? 'surface-active text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {min} м
                </button>
              );
            })}
          </div>

          <div className="my-8">
            <ChronometerDial
              size={256}
              progress={progress}
              displayText={formatClock(secondsLeft)}
              caption={isBreak ? 'Перерыв' : selectedHabit ? selectedHabit.name : 'Без привязки'}
              accentColor={accentColor}
            />
          </div>

          {/* Primary Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Сбросить"
              className="pressable hover-bg flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
            >
              <ArrowCounterClockwise size={17} />
            </button>

            <button
              type="button"
              onClick={toggleRun}
              className="pressable flex h-11 min-w-[144px] items-center justify-center gap-2 rounded-[8px] bg-[var(--accent)] px-6 text-[14px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              {running ? (
                <>
                  <Pause size={16} weight="fill" aria-hidden="true" />
                  Пауза
                </>
              ) : (
                <>
                  <Play size={16} weight="fill" aria-hidden="true" />
                  {secondsLeft < totalSeconds && secondsLeft > 0 ? 'Продолжить' : 'Начать'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleFinishNow}
              aria-label="Засчитать сейчас"
              title="Засчитать сейчас"
              className="pressable hover-bg flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--success)]"
            >
              <Check size={17} weight="bold" />
            </button>
          </div>

          {completedMsg && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <p
                role="status"
                className="rounded-[8px] border border-[var(--success)]/30 bg-[var(--success-soft)] px-3.5 py-1.5 text-[13px] text-[var(--success)]"
              >
                {completedMsg}
              </p>
              {!isBreak && (
                <button
                  type="button"
                  onClick={startBreak}
                  className="pressable hover-bg flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[13px] text-[var(--text-primary)]"
                >
                  <Coffee size={14} aria-hidden="true" />
                  <span>Перерыв 5 мин</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right Settings Rail: Ambient + Linked Habit */}
        <div className="space-y-4">
          <section className="card rounded-[12px] p-4">
            <h2 className="text-[14px] font-medium">Фоновый звук</h2>
            <p className="mt-1 text-[12.5px] text-[var(--text-tertiary)]">
              Генерируется на устройстве без загрузки файлов
            </p>
            <div className="mt-3 space-y-1" role="radiogroup" aria-label="Фоновый звук">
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
                    className={`pressable flex h-9 w-full items-center justify-between rounded-[8px] px-3 text-[13.5px] ${
                      active
                        ? 'surface-active border border-[var(--border-strong)] text-[var(--text-primary)]'
                        : 'border border-transparent text-[var(--text-secondary)] hover-bg'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        size={15}
                        className={active ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'}
                        aria-hidden="true"
                      />
                      <span>{opt.label}</span>
                    </span>
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card rounded-[12px] p-4">
            <h2 className="text-[14px] font-medium">Привязать к привычке</h2>
            <div className="mt-3 space-y-1">
              <button
                type="button"
                onClick={() => setSelectedHabitId(null)}
                className={`pressable flex h-9 w-full items-center gap-2.5 rounded-[8px] px-3 text-[13.5px] ${
                  selectedHabitId === null
                    ? 'surface-active border border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover-bg'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-tertiary)]" />
                <span className="truncate">Без привязки</span>
              </button>

              {activeHabits.map((h) => {
                const color = HABIT_COLORS[h.color];
                const active = selectedHabitId === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHabitId(h.id)}
                    className={`pressable flex h-9 w-full items-center gap-2.5 rounded-[8px] px-3 text-[13.5px] ${
                      active
                        ? 'surface-active border border-[var(--border-strong)] text-[var(--text-primary)]'
                        : 'border border-transparent text-[var(--text-secondary)] hover-bg'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color.swatch }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{h.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
