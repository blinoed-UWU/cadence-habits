import { useRef, useState } from 'react';
import {
  Archive,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  Database,
  DownloadSimple,
  Keyboard,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import type { AppState, Habit } from '../types/habit';
import { formatScheduleLabelRu } from '../lib/dates';
import { exportStateToJSON } from '../lib/storage';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS, TIME_OF_DAY_LABELS } from '../lib/theme';

interface ManageHabitsViewProps {
  state: AppState;
  isDark: boolean;
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onArchiveHabit: (habitId: string, archived: boolean) => void;
  onDeleteHabit: (habitId: string) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onImport: (rawJson: string) => { ok: boolean; message: string };
  onLoadDemo: () => void;
  onResetAll: () => void;
}

const SHORTCUTS = [
  { key: 'N', label: 'Создать новую привычку' },
  { key: '1 / 2 / 3', label: 'Переключить вкладки' },
  { key: '← / →', label: 'Сместить выбранный день' },
  { key: 'T', label: 'Вернуться к сегодня' },
  { key: 'D', label: 'Светлая / тёмная тема' },
  { key: 'Esc', label: 'Закрыть окно или панель' },
];

export function ManageHabitsView({
  state,
  isDark,
  onNewHabit,
  onEditHabit,
  onArchiveHabit,
  onDeleteHabit,
  onReorderHabit,
  onImport,
  onLoadDemo,
  onResetAll,
}: ManageHabitsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dataFeedback, setDataFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeHabits = state.habits.filter((h) => !h.archived);
  const archivedHabits = state.habits.filter((h) => h.archived);

  const handleExport = () => {
    const json = exportStateToJSON(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDataFeedback({ ok: true, message: 'Резервная копия сохранена в формате JSON.' });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImport(text);
      setDataFeedback(result);
    } catch {
      setDataFeedback({ ok: false, message: 'Не удалось прочитать выбранный файл.' });
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[32px]">
            Привычки
          </h1>
          <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
            Порядок, расписание, архив и локальные резервные копии
          </p>
        </div>

        <button
          type="button"
          onClick={onNewHabit}
          className="pressable flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[13.5px] font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          Добавить привычку
        </button>
      </div>

      {/* Active habits */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6">
        <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
          Активные ({activeHabits.length})
        </h2>

        {activeHabits.length === 0 ? (
          <p className="mt-4 text-[14px] text-[var(--text-secondary)]">
            Список активных привычек пуст.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[var(--border-hairline)]">
            {activeHabits.map((habit, idx) => {
              const Icon = HABIT_ICON_COMPONENTS[habit.icon];
              const color = HABIT_COLORS[habit.color];
              const accentInk = isDark ? color.darkInk : color.ink;
              const softBg = isDark ? color.darkSoftBg : color.softBg;

              return (
                <div
                  key={habit.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: softBg, color: accentInk }}
                      aria-hidden="true"
                    >
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                        {habit.name}
                      </p>
                      <p className="truncate text-[12.5px] text-[var(--text-secondary)]">
                        {habit.kind === 'counter'
                          ? `${habit.target} ${habit.unit || 'раз'} · `
                          : ''}
                        {TIME_OF_DAY_LABELS[habit.timeOfDay]} /{' '}
                        {formatScheduleLabelRu(habit.scheduleDays)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onReorderHabit(habit.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Поднять «${habit.name}» выше`}
                      className="pressable hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderHabit(habit.id, 'down')}
                      disabled={idx === activeHabits.length - 1}
                      aria-label={`Опустить «${habit.name}» ниже`}
                      className="pressable hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Редактировать «${habit.name}»`}
                      className="pressable hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <PencilSimple size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveHabit(habit.id, true)}
                      aria-label={`Архивировать «${habit.name}»`}
                      title="В архив"
                      className="pressable hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Archive size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Archived habits */}
      {archivedHabits.length > 0 && (
        <section className="surface-card rounded-[24px] p-5 sm:p-6">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Архив ({archivedHabits.length})
          </h2>
          <div className="mt-3 divide-y divide-[var(--border-hairline)]">
            {archivedHabits.map((habit) => {
              const Icon = HABIT_ICON_COMPONENTS[habit.icon];
              return (
                <div
                  key={habit.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 opacity-80"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      aria-hidden="true"
                    >
                      <Icon size={17} />
                    </span>
                    <span className="truncate text-[14.5px] font-medium text-[var(--text-primary)]">
                      {habit.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onArchiveHabit(habit.id, false)}
                      className="pressable hover-surface flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 text-[12.5px] font-medium text-[var(--text-primary)]"
                    >
                      <ArrowCounterClockwise size={14} aria-hidden="true" />
                      Восстановить
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Удалить «${habit.name}» навсегда`}
                      className="pressable flex h-8 w-8 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <Trash size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Data & Backup */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-card rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Данные и приватность
            </h2>
          </div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            Все отметки, счётчики и заметки хранятся локально в этом браузере. Сервера и
            аккаунтов нет — при необходимости сохраните резервную копию в JSON.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="pressable hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              <DownloadSimple size={15} aria-hidden="true" />
              Экспорт JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="pressable hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              <UploadSimple size={15} aria-hidden="true" />
              Импорт JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
            />

            <button
              type="button"
              onClick={onLoadDemo}
              className="pressable hover-surface h-9 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              Загрузить демо
            </button>
          </div>

          <div className="mt-3">
            {confirmReset ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5">
                <span className="text-[13px] font-medium text-[var(--danger)]">
                  Очистить все привычки и историю?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="pressable rounded-full px-3 py-1 text-[12.5px] font-medium text-[var(--text-primary)]"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      setDataFeedback({ ok: true, message: 'Данные очищены. Можно начать с чистого листа.' });
                    }}
                    className="pressable rounded-full bg-[var(--danger)] px-3.5 py-1 text-[12.5px] font-medium text-white"
                  >
                    Очистить
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="pressable text-[13px] font-medium text-[var(--danger)] hover:underline"
              >
                Начать с чистого листа
              </button>
            )}
          </div>

          {dataFeedback && (
            <p
              role="status"
              className={`mt-3 text-[13px] font-medium ${
                dataFeedback.ok ? 'text-[var(--success-text)]' : 'text-[var(--danger)]'
              }`}
            >
              {dataFeedback.message}
            </p>
          )}
        </section>

        {/* Keyboard shortcuts */}
        <section className="surface-card rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Горячие клавиши
            </h2>
          </div>

          <dl className="mt-4 divide-y divide-[var(--border-hairline)]">
            {SHORTCUTS.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                <dt className="text-[var(--text-secondary)]">{s.label}</dt>
                <dd className="shrink-0">
                  <kbd className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-sans text-[12px] font-medium text-[var(--text-primary)]">
                    {s.key}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
