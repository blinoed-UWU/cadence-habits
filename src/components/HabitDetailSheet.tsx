import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
import { SHEET_PANEL_VARIANTS } from '../lib/motion';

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

const HEATMAP_WEEKDAY_LABELS = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'];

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
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  const habitId = habit?.id ?? null;
  const existingNote = habitId ? (notes[habitId]?.[selectedDate] ?? '') : '';

  useEffect(() => {
    setNoteDraft(existingNote);
    setConfirmDelete(false);
    setSavedNotice(false);
  }, [habitId, selectedDate]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!habit) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [habit]);

  const handleNoteChange = (value: string) => {
    if (!habit) return;
    setNoteDraft(value);
    onSaveNote(habit.id, selectedDate, value);
    setSavedNotice(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <AnimatePresence>
      {habit && (
        <div
          className="fixed inset-0 z-40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-[3px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            variants={SHEET_PANEL_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 flex h-full w-full max-w-[460px] flex-col overflow-hidden bg-[var(--bg-surface)] shadow-[var(--shadow-modal)]"
          >
            {(() => {
              const Icon = HABIT_ICON_COMPONENTS[habit.icon];
              const color = HABIT_COLORS[habit.color];
              const accentInk = isDark ? color.darkInk : color.ink;
              const softBg = isDark ? color.darkSoftBg : color.softBg;

              const currentStreak = getCurrentStreak(habit, completions, todayIso, 365, freezes);
              const longestStreak = getLongestStreak(habit, completions, todayIso, freezes);
              const rate30 = getCompletionRate(habit, completions, todayIso, 30);
              const totalDays = getTotalCompletedDays(habit, completions);
              const heatmap = getHabitHeatmapData(habit, completions, todayIso, 12, freezes);

              return (
                <>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-6 py-5">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: softBg, color: accentInk }}
                        aria-hidden="true"
                      >
                        <Icon size={22} weight="regular" />
                      </span>
                      <div className="min-w-0">
                        <h2
                          id="detail-sheet-title"
                          className="truncate text-[20px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]"
                        >
                          {habit.name}
                        </h2>
                        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                          {habit.kind === 'counter'
                            ? `Цель: ${habit.target} ${habit.unit || 'раз'} · `
                            : ''}
                          {TIME_OF_DAY_LABELS[habit.timeOfDay]} /{' '}
                          {formatScheduleLabelRu(habit.scheduleDays)}
                        </p>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={onClose}
                      aria-label="Закрыть панель"
                      className="hover-surface flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X size={18} weight="bold" />
                    </motion.button>
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                    {habit.description && (
                      <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        {habit.description}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-[var(--bg-subtle)]/65 p-4">
                        <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
                          <Fire size={14} weight="fill" className="text-[#F59E0B]" aria-hidden="true" />
                          Текущая серия
                        </div>
                        <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                          {currentStreak}
                          <span className="ml-1 text-[13px] font-normal text-[var(--text-secondary)]">
                            дн.
                          </span>
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg-subtle)]/65 p-4">
                        <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
                          <Trophy size={14} weight="fill" className="text-[var(--accent)]" aria-hidden="true" />
                          Рекорд
                        </div>
                        <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                          {longestStreak}
                          <span className="ml-1 text-[13px] font-normal text-[var(--text-secondary)]">
                            дн.
                          </span>
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg-subtle)]/65 p-4">
                        <div className="text-[12px] text-[var(--text-secondary)]">За 30 дней</div>
                        <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                          {rate30}%
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[var(--bg-subtle)]/65 p-4">
                        <div className="text-[12px] text-[var(--text-secondary)]">Всего закрыто</div>
                        <p className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                          {totalDays}
                          <span className="ml-1 text-[13px] font-normal text-[var(--text-secondary)]">
                            дн.
                          </span>
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                          Активность за 12 недель
                        </h3>
                        <span className="text-[12px] text-[var(--text-secondary)]">
                          до {formatShortDayRu(todayIso)}
                        </span>
                      </div>

                      <div className="rounded-2xl border border-[var(--border-hairline)] p-4">
                        <div className="heatmap-scroll flex gap-2 overflow-x-auto pb-1">
                          <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] text-[var(--text-tertiary)]">
                            {HEATMAP_WEEKDAY_LABELS.map((label, idx) => (
                              <span key={idx} className="flex h-[18px] items-center leading-none">
                                {label}
                              </span>
                            ))}
                          </div>
                          <div className="flex gap-1.5">
                            {heatmap.map((col, colIdx) => (
                              <div key={colIdx} className="grid grid-rows-7 gap-1.5">
                                {col.map((cell) => {
                                  const isFuture = cell.isoDate > todayIso;
                                  const cellBg = isFuture
                                    ? 'transparent'
                                    : cell.frozen
                                      ? 'var(--frost)'
                                      : cell.level === 4
                                        ? color.swatch
                                        : cell.level >= 1
                                          ? softBg
                                          : 'var(--ring-track)';
                                  return (
                                    <span
                                      key={cell.isoDate}
                                      title={
                                        isFuture
                                          ? formatShortDayRu(cell.isoDate)
                                          : cell.frozen
                                            ? `${formatShortDayRu(cell.isoDate)}: заморозка`
                                            : `${formatShortDayRu(cell.isoDate)}: ${Math.round(cell.ratio * 100)}%`
                                      }
                                      className="h-[18px] w-[18px] rounded-[5px]"
                                      style={{
                                        backgroundColor: cellBg,
                                        border:
                                          cell.level >= 1 && cell.level < 4 && !cell.frozen
                                            ? `1px solid ${color.swatch}66`
                                            : isFuture
                                              ? '1px dashed var(--border-hairline)'
                                              : 'none',
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <label
                          htmlFor="habit-note-input"
                          className="text-[14px] font-semibold text-[var(--text-primary)]"
                        >
                          Заметка на {formatShortDayRu(selectedDate)}
                        </label>
                        <AnimatePresence>
                          {savedNotice && (
                            <motion.span
                              initial={{ opacity: 0, y: 2 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              className="flex items-center gap-1 text-[12px] font-medium text-[var(--success-text)]"
                            >
                              <Check size={12} weight="bold" aria-hidden="true" />
                              Сохранено
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <textarea
                        id="habit-note-input"
                        value={noteDraft}
                        onChange={(e) => handleNoteChange(e.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="Как прошёл день, что помогло или помешало..."
                        className="w-full resize-none rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-[14px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <p className="mt-1.5 text-[12px] text-[var(--text-tertiary)]">
                        {formatHeaderDateRu(selectedDate)} · хранится только в этом браузере
                      </p>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="border-t border-[var(--border-hairline)] px-6 py-4">
                    {confirmDelete ? (
                      <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--danger-soft)] px-4 py-3">
                        <span className="text-[13px] font-medium text-[var(--danger)]">
                          Удалить вместе с историей?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="pressable rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-black/10 dark:hover:bg-white/10"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(habit.id);
                              onClose();
                            }}
                            className="pressable rounded-full bg-[var(--danger)] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                          >
                            Удалить
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              onClose();
                              onEdit(habit);
                            }}
                            className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
                          >
                            <PencilSimple size={15} aria-hidden="true" />
                            Изменить
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              onArchive(habit.id, !habit.archived);
                              onClose();
                            }}
                            className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium text-[var(--text-primary)]"
                          >
                            {habit.archived ? (
                              <>
                                <ArrowCounterClockwise size={15} aria-hidden="true" />
                                Вернуть
                              </>
                            ) : (
                              <>
                                <Archive size={15} aria-hidden="true" />
                                В архив
                              </>
                            )}
                          </motion.button>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => setConfirmDelete(true)}
                          aria-label="Удалить привычку"
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                        >
                          <Trash size={16} />
                        </motion.button>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
