import { useRef, useState } from 'react';
import {
  Archive,
  ArrowCircleDown,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  ArrowsClockwise,
  DownloadSimple,
  Moon,
  PencilSimple,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import type { AppState, Habit, HabitPack } from '../types/habit';
import type { useAppUpdater } from '../hooks/useAppUpdater';
import { formatScheduleLabelRu, getTodayISO } from '../lib/dates';
import { exportStateToJSON } from '../lib/storage';
import { HABIT_PACKS } from '../lib/packs';
import { HABIT_COLORS, TIME_OF_DAY_LABELS } from '../lib/theme';

interface ManageHabitsViewProps {
  state: AppState;
  isDark: boolean;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onEditHabit: (habit: Habit) => void;
  onArchiveHabit: (habitId: string, archived: boolean) => void;
  onDeleteHabit: (habitId: string) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onAddPack: (pack: HabitPack) => number;
  onImport: (rawJson: string) => { ok: boolean; message: string };
  onResetAll: () => void;
  updater: ReturnType<typeof useAppUpdater>;
}

export function ManageHabitsView({
  state,
  isDark,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  onEditHabit,
  onArchiveHabit,
  onDeleteHabit,
  onReorderHabit,
  onAddPack,
  onImport,
  onResetAll,
  updater,
}: ManageHabitsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dataMsg, setDataMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeHabits = state.habits.filter((h) => !h.archived);
  const archivedHabits = state.habits.filter((h) => h.archived);

  const handleExport = () => {
    const json = exportStateToJSON(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-backup-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDataMsg({ ok: true, text: 'Резервная копия JSON сохранена.' });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = onImport(text);
      setDataMsg({ ok: res.ok, text: res.message });
    } catch {
      setDataMsg({ ok: false, text: 'Не удалось прочитать файл.' });
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="view-enter space-y-5">
      <div>
        <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em] md:text-[32px]">
          Настройки
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Привычки, оформление, обновления и локальные копии данных
        </p>
      </div>

      {/* Updates */}
      <section className="card rounded-[12px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ArrowCircleDown size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <div>
              <h2 className="text-[15px] font-medium">Обновления</h2>
              <p className="font-mono text-[12px] text-[var(--text-tertiary)]">
                Версия v{updater.currentVersion}
                {updater.updateAvailable ? ` / доступна ${updater.updateAvailable.release.tagName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {updater.updateAvailable && (
              <button
                type="button"
                disabled={updater.downloading}
                onClick={() => void updater.installUpdate()}
                className="pressable h-9 rounded-[8px] bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-ink)] disabled:opacity-60"
              >
                {updater.downloading
                  ? updater.progress && updater.progress.percent >= 0
                    ? `${updater.progress.percent}%`
                    : 'Загрузка'
                  : updater.canAutoInstall
                    ? 'Обновить'
                    : 'Скачать'}
              </button>
            )}
            <button
              type="button"
              disabled={updater.checking}
              onClick={() => void updater.checkForUpdates(true)}
              className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3.5 text-[13px] font-medium"
            >
              <ArrowsClockwise
                size={14}
                className={updater.checking ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{updater.checking ? 'Проверка' : 'Проверить'}</span>
            </button>
          </div>
        </div>
        {(updater.statusText || updater.lastCheckMessage) && (
          <p role="status" className="mt-2.5 text-[12.5px] text-[var(--text-secondary)]">
            {updater.statusText ?? updater.lastCheckMessage}
          </p>
        )}
      </section>

      {/* Appearance & Sound */}
      <section className="card divide-y divide-[var(--border)] rounded-[12px] px-5">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2.5 text-[14.5px] font-medium">
            {isDark ? (
              <Moon size={16} className="text-[var(--text-tertiary)]" />
            ) : (
              <Sun size={16} className="text-[var(--text-tertiary)]" />
            )}
            <span>Тёмная тема</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={onToggleTheme}
            className={`relative h-6 w-11 rounded-[6px] border transition-colors ${
              isDark
                ? 'border-[var(--accent)] bg-[var(--accent)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]'
            }`}
          >
            <span
              className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-[3px] transition-transform duration-150 ${
                isDark ? 'bg-[#10100F]' : 'bg-[var(--text-primary)]'
              }`}
              style={{ transform: isDark ? 'translateX(20px)' : 'translateX(0px)' }}
            />
          </button>
        </div>

        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2.5 text-[14.5px] font-medium">
            {soundEnabled ? (
              <SpeakerHigh size={16} className="text-[var(--text-tertiary)]" />
            ) : (
              <SpeakerSlash size={16} className="text-[var(--text-tertiary)]" />
            )}
            <span>Звуковые отклики</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            onClick={onToggleSound}
            className={`relative h-6 w-11 rounded-[6px] border transition-colors ${
              soundEnabled
                ? 'border-[var(--accent)] bg-[var(--accent)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]'
            }`}
          >
            <span
              className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-[3px] transition-transform duration-150 ${
                soundEnabled ? 'bg-[#10100F]' : 'bg-[var(--text-primary)]'
              }`}
              style={{ transform: soundEnabled ? 'translateX(20px)' : 'translateX(0px)' }}
            />
          </button>
        </div>
      </section>

      {/* Active Habits */}
      <section className="card overflow-hidden rounded-[12px]">
        <div className="flex items-baseline justify-between border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="text-[15px] font-medium">Мои привычки</h2>
          <span className="font-mono text-[12px] text-[var(--text-tertiary)]">
            {activeHabits.length}
          </span>
        </div>
        {activeHabits.length === 0 ? (
          <p className="px-5 py-6 text-[13.5px] text-[var(--text-secondary)]">
            Список пока пуст — создайте привычку или подключите набор ниже.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {activeHabits.map((habit, idx) => {
              const color = HABIT_COLORS[habit.color];
              return (
                <div key={habit.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: color.swatch }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium">{habit.name}</p>
                      <p className="truncate text-[12px] text-[var(--text-tertiary)]">
                        {TIME_OF_DAY_LABELS[habit.timeOfDay]} / {formatScheduleLabelRu(habit.scheduleDays)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onReorderHabit(habit.id, 'up')}
                      disabled={idx === 0}
                      aria-label="Выше"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-25"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderHabit(habit.id, 'down')}
                      disabled={idx === activeHabits.length - 1}
                      aria-label="Ниже"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-25"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label="Изменить"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <PencilSimple size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveHabit(habit.id, true)}
                      aria-label="В архив"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <Archive size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Starter Packs */}
      <section className="card rounded-[12px] p-5">
        <h2 className="text-[15px] font-medium">Готовые наборы</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {HABIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="flex flex-col rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] p-3.5"
            >
              <h3 className="text-[14px] font-medium">{pack.title}</h3>
              <p className="mt-1 flex-1 text-[12px] text-[var(--text-tertiary)]">{pack.subtitle}</p>
              <button
                type="button"
                onClick={() => onAddPack(pack)}
                className="pressable hover-bg mt-3 h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg-surface)] text-[12.5px] font-medium"
              >
                Добавить
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Archived */}
      {archivedHabits.length > 0 && (
        <section className="card overflow-hidden rounded-[12px]">
          <div className="flex items-baseline justify-between border-b border-[var(--border)] px-5 py-3.5">
            <h2 className="text-[15px] font-medium">Архив</h2>
            <span className="font-mono text-[12px] text-[var(--text-tertiary)]">
              {archivedHabits.length}
            </span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {archivedHabits.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 px-5 py-3">
                <span className="truncate text-[14px] text-[var(--text-secondary)]">{h.name}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onArchiveHabit(h.id, false)}
                    className="pressable hover-bg flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-[12px] font-medium"
                  >
                    <ArrowCounterClockwise size={13} />
                    Вернуть
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(h.id)}
                    aria-label="Удалить навсегда"
                    className="pressable flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Backup & Reset */}
      <section className="card rounded-[12px] p-5">
        <h2 className="text-[15px] font-medium">Данные</h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Всё хранится локально на устройстве, без аккаунтов и серверов.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-4 text-[13px] font-medium"
          >
            <DownloadSimple size={14} />
            Экспорт JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-4 text-[13px] font-medium"
          >
            <UploadSimple size={14} />
            Импорт JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>

        <div className="mt-4 border-t border-[var(--border)] pt-3.5">
          {confirmReset ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-[var(--danger)]">
                Сбросить все привычки и историю?
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[12.5px] font-medium"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="rounded-[6px] bg-[var(--danger)] px-3 py-1 text-[12.5px] font-medium text-white"
                >
                  Сбросить
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[13px] font-medium text-[var(--danger)] hover:underline"
            >
              Начать с чистого листа
            </button>
          )}
        </div>

        {dataMsg && (
          <p className={`mt-2.5 text-[12.5px] ${dataMsg.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
            {dataMsg.text}
          </p>
        )}
      </section>
    </div>
  );
}
