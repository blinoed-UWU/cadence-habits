import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArrowCircleDown,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  ArrowsClockwise,
  Database,
  DownloadSimple,
  Keyboard,
  PencilSimple,
  Plus,
  SpeakerHigh,
  SpeakerSlash,
  StackPlus,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import type { AppState, Habit, HabitPack } from '../types/habit';
import type { useAppUpdater } from '../hooks/useAppUpdater';
import { formatScheduleLabelRu } from '../lib/dates';
import { exportStateToJSON } from '../lib/storage';
import { HABIT_PACKS } from '../lib/packs';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS, TIME_OF_DAY_LABELS } from '../lib/theme';

interface ManageHabitsViewProps {
  state: AppState;
  isDark: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onArchiveHabit: (habitId: string, archived: boolean) => void;
  onDeleteHabit: (habitId: string) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onAddPack: (pack: HabitPack) => number;
  onImport: (rawJson: string) => { ok: boolean; message: string };
  onLoadDemo: () => void;
  onResetAll: () => void;
  updater: ReturnType<typeof useAppUpdater>;
}

const SHORTCUTS = [
  { key: 'N', label: 'Создать новую привычку' },
  { key: '1 / 2 / 3 / 4', label: 'Переключить вкладки' },
  { key: '← / →', label: 'Сместить выбранный день' },
  { key: 'T', label: 'Вернуться к сегодня' },
  { key: 'D', label: 'Светлая / тёмная тема' },
  { key: 'Esc', label: 'Закрыть окно или панель' },
];

export function ManageHabitsView({
  state,
  isDark,
  soundEnabled,
  onToggleSound,
  onNewHabit,
  onEditHabit,
  onArchiveHabit,
  onDeleteHabit,
  onReorderHabit,
  onAddPack,
  onImport,
  onLoadDemo,
  onResetAll,
  updater,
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
            Порядок, готовые наборы, архив и локальные резервные копии
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onNewHabit}
          className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[13.5px] font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          Добавить привычку
        </motion.button>
      </div>

      {/* Curated Starter Packs */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <StackPlus size={18} className="text-[var(--accent)]" aria-hidden="true" />
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Готовые наборы
          </h2>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Подключите продуманную связку привычек в один клик — дубликаты автоматически пропускаются
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {HABIT_PACKS.map((pack) => {
            const Icon = HABIT_ICON_COMPONENTS[pack.icon];
            const color = HABIT_COLORS[pack.accent];
            const accentInk = isDark ? color.darkInk : color.ink;
            const softBg = isDark ? color.darkSoftBg : color.softBg;
            return (
              <div
                key={pack.id}
                className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 p-4"
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: softBg, color: accentInk }}
                  aria-hidden="true"
                >
                  <Icon size={18} weight="fill" />
                </span>
                <h3 className="mt-3 text-[14.5px] font-semibold text-[var(--text-primary)]">
                  {pack.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                  {pack.subtitle}
                </p>
                <ul className="mt-3 flex-1 space-y-1 text-[12px] text-[var(--text-tertiary)]">
                  {pack.habits.map((h) => (
                    <li key={h.name} className="truncate">
                      · {h.name}
                    </li>
                  ))}
                </ul>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onAddPack(pack)}
                  className="hover-surface mt-4 h-9 w-full rounded-full bg-[var(--bg-elevated)] text-[12.5px] font-medium text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]"
                >
                  Добавить набор
                </motion.button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active habits */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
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
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onReorderHabit(habit.id, 'up')}
                      disabled={idx === 0}
                      aria-label={`Поднять «${habit.name}» выше`}
                      className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowUp size={15} />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onReorderHabit(habit.id, 'down')}
                      disabled={idx === activeHabits.length - 1}
                      aria-label={`Опустить «${habit.name}» ниже`}
                      className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                    >
                      <ArrowDown size={15} />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Редактировать «${habit.name}»`}
                      className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <PencilSimple size={15} />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onArchiveHabit(habit.id, true)}
                      aria-label={`Архивировать «${habit.name}»`}
                      title="В архив"
                      className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Archive size={15} />
                    </motion.button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Archived habits */}
      {archivedHabits.length > 0 && (
        <section className="surface-card rounded-[26px] p-5 sm:p-6">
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
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onArchiveHabit(habit.id, false)}
                      className="hover-surface flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 text-[12.5px] font-medium text-[var(--text-primary)]"
                    >
                      <ArrowCounterClockwise size={14} aria-hidden="true" />
                      Восстановить
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Удалить «${habit.name}» навсегда`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <Trash size={15} />
                    </motion.button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Updates */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"
              aria-hidden="true"
            >
              <ArrowCircleDown size={21} weight="fill" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Обновления приложения
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Текущая версия: v{updater.currentVersion}
                {updater.updateAvailable ? ` · доступна ${updater.updateAvailable.release.tagName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {updater.updateAvailable && (
              <motion.button
                type="button"
                disabled={updater.downloading}
                whileTap={{ scale: 0.94 }}
                onClick={() => void updater.installUpdate()}
                className="h-9 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-70"
              >
                {updater.downloading
                  ? updater.progress && updater.progress.percent >= 0
                    ? `Скачивание ${updater.progress.percent}%`
                    : 'Загрузка...'
                  : updater.canAutoInstall
                    ? 'Обновить сейчас'
                    : 'Скачать'}
              </motion.button>
            )}
            <motion.button
              type="button"
              disabled={updater.checking}
              whileTap={{ scale: 0.94 }}
              onClick={() => void updater.checkForUpdates(true)}
              className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)] disabled:opacity-60"
            >
              <ArrowsClockwise
                size={15}
                className={updater.checking ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{updater.checking ? 'Проверка...' : 'Проверить обновления'}</span>
            </motion.button>
          </div>
        </div>

        {(updater.statusText || updater.lastCheckMessage) && (
          <p role="status" className="mt-3 text-[13px] text-[var(--text-secondary)]">
            {updater.statusText ?? updater.lastCheckMessage}
          </p>
        )}
      </section>

      {/* Data, Sound & Shortcuts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Database size={18} className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Данные и ощущения
            </h2>
          </div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            Все отметки, настроение и заметки хранятся локально. Сервера и аккаунтов нет — при
            необходимости сохраните резервную копию в JSON.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)]/55 px-4 py-3">
            <div className="flex items-center gap-2.5">
              {soundEnabled ? (
                <SpeakerHigh size={17} className="text-[var(--accent)]" aria-hidden="true" />
              ) : (
                <SpeakerSlash size={17} className="text-[var(--text-tertiary)]" aria-hidden="true" />
              )}
              <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                Тихие звуковые отклики
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              onClick={onToggleSound}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                soundEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <motion.span
                animate={{ x: soundEnabled ? 22 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                className="absolute top-0.5 left-0 h-5 w-5 rounded-full bg-white shadow-sm"
              />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleExport}
              className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              <DownloadSimple size={15} aria-hidden="true" />
              Экспорт JSON
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => fileInputRef.current?.click()}
              className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              <UploadSimple size={15} aria-hidden="true" />
              Импорт JSON
            </motion.button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
            />

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onLoadDemo}
              className="hover-surface h-9 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
            >
              Загрузить демо
            </motion.button>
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
                      setDataFeedback({
                        ok: true,
                        message: 'Данные очищены. Можно начать с чистого листа.',
                      });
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
        <section className="surface-card rounded-[26px] p-5 sm:p-6">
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
