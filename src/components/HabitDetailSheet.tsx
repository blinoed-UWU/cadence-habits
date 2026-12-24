import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowCounterClockwise,
  Check,
  Fire,
  PencilSimple,
  Trash,
  Trophy,
  X,
} from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit, NotesMap } from '../types/habit';
import {
  getCompletionRate,
  getCurrentStreak,
  getHabitHeatmapData,
  getLongestStreak,
  getTotalCompletedDays,
} from '../lib/analytics';
import { formatHeaderDateRu, formatScheduleLabelRu, formatShortDayRu } from '../lib/dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS, TIME_OF_DAY_LABELS } from '../lib/theme';

interface HabitDetailSheetProps {
  habit: Habit | null;
  completions: CompletionMap;
  notes: NotesMap;
  freezes: FreezeMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onClose: () => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habitId: string, archived: boolean) => void;
  onDelete: (habitId: string) => void;
  onSaveNote: (habitId: string, isoDate: string, text: string) => void;
}

export function HabitDetailSheet({
  habit,
  completions,
  notes,
  freezes,
  selectedDate,
  todayIso,
  isDark,
  onClose,
  onEdit,
  onArchive,
  onDelete,
  onSaveNote,
}: HabitDetailSheetProps) {
  const [noteDraft, setNoteDraft] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const timerRef = useRef<number | null>(null);

  const habitId = habit?.id ?? null;
  const existingNote = habitId ? (notes[habitId]?.[selectedDate] ?? '') : '';

  useEffect(() => {
    setNoteDraft(existingNote);
    setConfirmDelete(false);
    setSaved(false);
  }, [habitId, selectedDate]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!habit) return null;

  const Icon = HABIT_ICON_COMPONENTS[habit.icon];
  const color = HABIT_COLORS[habit.color];
  const ink = isDark ? color.darkInk : color.ink;
  const bg = isDark ? color.darkSoftBg : color.softBg;

  const currentStreak = getCurrentStreak(habit, completions, todayIso, 365, freezes);
  const longestStreak = getLongestStreak(habit, completions, todayIso, freezes);
  const rate30 = getCompletionRate(habit, completions, todayIso, 30);
  const totalDays = getTotalCompletedDays(habit, completions);
  const heatmap = getHabitHeatmapData(habit, completions, todayIso, 12, freezes);

  const handleNote = (val: string) => {
    setNoteDraft(val);
    onSaveNote(habit.id, selectedDate, val);
    setSaved(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="backdrop-enter fixed inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="sheet-enter safe-top safe-bottom relative z-10 flex h-full w-full max-w-[420px] flex-col border-l border-[var(--border)] bg-[var(--bg-surface)]">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: bg, color: ink }}
            >
              <Icon size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[18px] font-semibold">{habit.name}</h2>
              <p className="truncate text-[12.5px] text-[var(--text-secondary)]">
                {TIME_OF_DAY_LABELS[habit.timeOfDay]} / {formatScheduleLabelRu(habit.scheduleDays)}
              </p>
            </div>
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

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {habit.description && (
            <p className="text-[14px] text-[var(--text-secondary)]">{habit.description}</p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center gap-1 text-[12px] text-[var(--text-secondary)]">
                <Fire size={13} weight="fill" className="text-[#F59E0B]" />
                Серия
              </div>
              <p className="tabular-nums mt-1 text-[22px] font-semibold">{currentStreak} дн.</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center gap-1 text-[12px] text-[var(--text-secondary)]">
                <Trophy size={13} weight="fill" className="text-[var(--accent)]" />
                Рекорд
              </div>
              <p className="tabular-nums mt-1 text-[22px] font-semibold">{longestStreak} дн.</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[12px] text-[var(--text-secondary)]">За 30 дней</div>
              <p className="tabular-nums mt-1 text-[22px] font-semibold">{rate30}%</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[12px] text-[var(--text-secondary)]">Всего</div>
              <p className="tabular-nums mt-1 text-[22px] font-semibold">{totalDays} дн.</p>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 text-[13.5px] font-semibold">Последние 12 недель</h3>
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] p-3">
              <div className="flex gap-1.5">
                {heatmap.map((col, ci) => (
                  <div key={ci} className="grid grid-rows-7 gap-1.5">
                    {col.map((cell) => {
                      const future = cell.isoDate > todayIso;
                      return (
                        <span
                          key={cell.isoDate}
                          className="h-4 w-4 rounded-[3px]"
                          style={{
                            backgroundColor: future
                              ? 'transparent'
                              : cell.frozen
                                ? 'var(--frost)'
                                : cell.level === 4
                                  ? color.swatch
                                  : cell.level >= 1
                                    ? bg
                                    : 'var(--ring-track)',
                            border: future ? '1px dashed var(--border)' : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="detail-note" className="text-[13.5px] font-semibold">
                Заметка на {formatShortDayRu(selectedDate)}
              </label>
              {saved && (
                <span className="flex items-center gap-1 text-[12px] font-medium text-[var(--success)]">
                  <Check size={12} weight="bold" />
                  Сохранено
                </span>
              )}
            </div>
            <textarea
              id="detail-note"
              value={noteDraft}
              onChange={(e) => handleNote(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Короткая заметка о дне..."
              className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <p className="mt-1 text-[11.5px] text-[var(--text-tertiary)]">
              {formatHeaderDateRu(selectedDate)}
            </p>
          </div>
        </div>

        <div className="border-t border-[var(--border)] px-5 py-3.5">
          {confirmDelete ? (
            <div className="flex items-center justify-between rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-[var(--danger)]">Удалить привычку?</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="text-[12.5px]">
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(habit.id);
                    onClose();
                  }}
                  className="rounded-full bg-[var(--danger)] px-3 py-1 text-[12.5px] font-medium text-white"
                >
                  Удалить
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(habit);
                  }}
                  className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium"
                >
                  <PencilSimple size={15} />
                  Изменить
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onArchive(habit.id, !habit.archived);
                    onClose();
                  }}
                  className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium"
                >
                  {habit.archived ? <ArrowCounterClockwise size={15} /> : <Archive size={15} />}
                  {habit.archived ? 'Вернуть' : 'Архив'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Удалить"
                className="pressable flex h-9 w-9 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                <Trash size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
