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
import { formatScheduleLabelRu } from '../lib/dates';
import { exportStateToJSON } from '../lib/storage';
import { HABIT_PACKS } from '../lib/packs';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS, TIME_OF_DAY_LABELS } from '../lib/theme';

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
    link.download = `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
    <div className="view-enter space-y-4">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.025em] md:text-[30px]">Настройки</h1>
        <p className="mt-0.5 text-[14px] text-[var(--text-secondary)]">
          Привычки, оформление, обновления и резервные копии
        </p>
      </div>

      {/* Updates */}
      <section className="card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ArrowCircleDown size={20} weight="fill" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold">Обновления</h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Версия v{updater.currentVersion}
                {updater.updateAvailable ? ` · доступна ${updater.updateAvailable.release.tagName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {updater.updateAvailable && (
              <button
                type="button"
                disabled={updater.downloading}
                onClick={() => void updater.installUpdate()}
                className="pressable h-9 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white disabled:opacity-70"
              >
                {updater.downloading
                  ? updater.progress && updater.progress.percent >= 0
                    ? `${updater.progress.percent}%`
                    : 'Загрузка...'
                  : updater.canAutoInstall
                    ? 'Обновить'
                    : 'Скачать'}
              </button>
            )}
            <button
              type="button"
              disabled={updater.checking}
              onClick={() => void updater.checkForUpdates(true)}
              className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3.5 text-[13px] font-medium"
            >
              <ArrowsClockwise
                size={15}
                className={updater.checking ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>{updater.checking ? 'Проверка...' : 'Проверить'}</span>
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
      <section className="card divide-y divide-[var(--border)] rounded-2xl px-4 sm:px-5">
        <div className="flex items-center justify-between py-3.5">
          <div className="flex items-center gap-2.5 text-[14.5px] font-medium">
            {isDark ? <Moon size={18} /> : <Sun size={18} />}
            <span>Тёмная тема</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={onToggleTheme}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              isDark ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className="absolute top-0.5 left-0 h-5 w-5 rounded-full bg-white transition-transform duration-150"
              style={{ transform: isDark ? 'translateX(22px)' : 'translateX(2px)' }}
            />
          </button>
        </div>

        <div className="flex items-center justify-between py-3.5">
          <div className="flex items-center gap-2.5 text-[14.5px] font-medium">
            {soundEnabled ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
            <span>Звуковые отклики</span>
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
            <span
              className="absolute top-0.5 left-0 h-5 w-5 rounded-full bg-white transition-transform duration-150"
              style={{ transform: soundEnabled ? 'translateX(22px)' : 'translateX(2px)' }}
            />
          </button>
        </div>
      </section>

      {/* Active Habits */}
      <section className="card rounded-2xl p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Мои привычки ({activeHabits.length})</h2>
        {activeHabits.length === 0 ? (
          <p className="mt-3 text-[13.5px] text-[var(--text-secondary)]">
            Пока пусто — добавьте привычку или подключите готовый набор ниже.
          </p>
        ) : (
          <div className="mt-2 divide-y divide-[var(--border)]">
            {activeHabits.map((habit, idx) => {
              const Icon = HABIT_ICON_COMPONENTS[habit.icon];
              const color = HABIT_COLORS[habit.color];
              const ink = isDark ? color.darkInk : color.ink;
              const bg = isDark ? color.darkSoftBg : color.softBg;
              return (
                <div key={habit.id} className="flex items-center justify-between gap-2 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: bg, color: ink }}
                      aria-hidden="true"
                    >
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-medium">{habit.name}</p>
                      <p className="truncate text-[12px] text-[var(--text-secondary)]">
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
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] disabled:opacity-30"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderHabit(habit.id, 'down')}
                      disabled={idx === activeHabits.length - 1}
                      aria-label="Ниже"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] disabled:opacity-30"
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label="Изменить"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)]"
                    >
                      <PencilSimple size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onArchiveHabit(habit.id, true)}
                      aria-label="В архив"
                      className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)]"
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

      {/* Optional Starter Packs */}
      <section className="card rounded-2xl p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Готовые наборы</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {HABIT_PACKS.map((pack) => (
            <div key={pack.id} className="flex flex-col rounded-xl border border-[var(--border)] p-3.5">
              <h3 className="text-[14px] font-semibold">{pack.title}</h3>
              <p className="mt-0.5 flex-1 text-[12px] text-[var(--text-secondary)]">{pack.subtitle}</p>
              <button
                type="button"
                onClick={() => onAddPack(pack)}
                className="pressable hover-bg mt-3 h-8 w-full rounded-full bg-[var(--bg-subtle)] text-[12.5px] font-medium"
              >
                Добавить
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Archived */}
      {archivedHabits.length > 0 && (
        <section className="card rounded-2xl p-4 sm:p-5">
          <h2 className="text-[15px] font-semibold">Архив ({archivedHabits.length})</h2>
          <div className="mt-2 divide-y divide-[var(--border)]">
            {archivedHabits.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate text-[14px] text-[var(--text-secondary)]">{h.name}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onArchiveHabit(h.id, false)}
                    className="pressable hover-bg flex h-8 items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 text-[12px] font-medium"
                  >
                    <ArrowCounterClockwise size={13} />
                    Вернуть
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(h.id)}
                    aria-label="Удалить навсегда"
                    className="pressable flex h-8 w-8 items-center justify-center rounded-full text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Backup & Reset */}
      <section className="card rounded-2xl p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Данные</h2>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Всё хранится локально на устройстве — без серверов и аккаунтов.
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium"
          >
            <DownloadSimple size={15} />
            Экспорт JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pressable hover-bg flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-4 text-[13px] font-medium"
          >
            <UploadSimple size={15} />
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

        <div className="mt-3">
          {confirmReset ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-[var(--danger)]">
                Сбросить все привычки и историю?
              </span>
              <div className="flex gap-2">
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
                  className="rounded-full bg-[var(--danger)] px-3 py-1 text-[12.5px] font-medium text-white"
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
          <p className={`mt-2.5 text-[12.5px] font-medium ${dataMsg.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
            {dataMsg.text}
          </p>
        )}
      </section>
    </div>
  );
}
