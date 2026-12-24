import { useEffect, useState } from 'react';
import { X } from '@phosphor-icons/react';
import type {
  Habit,
  HabitColor,
  HabitDraft,
  HabitIconName,
  HabitKind,
  TimeOfDay,
  WeekdayIndex,
} from '../types/habit';
import { MONDAY_FIRST_DAYS } from '../lib/dates';
import {
  HABIT_COLOR_LIST,
  HABIT_ICON_COMPONENTS,
  HABIT_ICON_LIST,
  TIME_OF_DAY_OPTIONS,
} from '../lib/theme';

interface HabitModalProps {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSubmit: (draft: HabitDraft) => void;
}

const STARTER_TEMPLATES: { label: string; draft: HabitDraft }[] = [
  {
    label: 'Зарядка 15 мин',
    draft: {
      name: 'Зарядка',
      description: 'Лёгкая разминка для спины и суставов',
      kind: 'boolean',
      target: 1,
      unit: '',
      color: 'emerald',
      icon: 'Barbell',
      timeOfDay: 'morning',
      scheduleDays: [1, 2, 3, 4, 5, 6],
    },
  },
  {
    label: '8 стаканов воды',
    draft: {
      name: 'Вода',
      description: 'Стакан воды каждые пару часов',
      kind: 'counter',
      target: 8,
      unit: 'стак.',
      color: 'blue',
      icon: 'Drop',
      timeOfDay: 'anytime',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
    },
  },
  {
    label: 'Сон до 23:30',
    draft: {
      name: 'Отбой до 23:30',
      description: 'Убрать экран за 30 минут до сна',
      kind: 'boolean',
      target: 1,
      unit: '',
      color: 'indigo',
      icon: 'MoonStars',
      timeOfDay: 'evening',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
    },
  },
];

const DEFAULT_DRAFT: HabitDraft = {
  name: '',
  description: '',
  kind: 'boolean',
  target: 1,
  unit: 'мин',
  color: 'blue',
  icon: 'Sparkle',
  timeOfDay: 'morning',
  scheduleDays: [0, 1, 2, 3, 4, 5, 6],
};

export function HabitModal({ open, editingHabit, onClose, onSubmit }: HabitModalProps) {
  const [name, setName] = useState(DEFAULT_DRAFT.name);
  const [description, setDescription] = useState(DEFAULT_DRAFT.description);
  const [kind, setKind] = useState<HabitKind>(DEFAULT_DRAFT.kind);
  const [target, setTarget] = useState<number>(8);
  const [unit, setUnit] = useState<string>('стак.');
  const [color, setColor] = useState<HabitColor>(DEFAULT_DRAFT.color);
  const [icon, setIcon] = useState<HabitIconName>(DEFAULT_DRAFT.icon);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(DEFAULT_DRAFT.timeOfDay);
  const [scheduleDays, setScheduleDays] = useState<WeekdayIndex[]>(DEFAULT_DRAFT.scheduleDays);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description);
      setKind(editingHabit.kind);
      setTarget(editingHabit.kind === 'counter' ? editingHabit.target : 8);
      setUnit(editingHabit.unit || 'раз');
      setColor(editingHabit.color);
      setIcon(editingHabit.icon);
      setTimeOfDay(editingHabit.timeOfDay);
      setScheduleDays(editingHabit.scheduleDays);
    } else {
      setName('');
      setDescription('');
      setKind('boolean');
      setTarget(8);
      setUnit('стак.');
      setColor('blue');
      setIcon('Sparkle');
      setTimeOfDay('morning');
      setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setError(null);
  }, [open, editingHabit]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const applyTemplate = (draft: HabitDraft) => {
    setName(draft.name);
    setDescription(draft.description);
    setKind(draft.kind);
    setTarget(draft.kind === 'counter' ? draft.target : 8);
    setUnit(draft.unit || 'раз');
    setColor(draft.color);
    setIcon(draft.icon);
    setTimeOfDay(draft.timeOfDay);
    setScheduleDays(draft.scheduleDays);
    setError(null);
  };

  const toggleDay = (day: WeekdayIndex) => {
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название привычки.');
      return;
    }
    if (scheduleDays.length === 0) {
      setError('Выберите хотя бы один день недели.');
      return;
    }
    if (kind === 'counter' && (!Number.isFinite(target) || target < 1)) {
      setError('Цель для счётчика должна быть не меньше 1.');
      return;
    }

    onSubmit({
      name: trimmed,
      description: description.trim(),
      kind,
      target: kind === 'boolean' ? 1 : Math.min(999, Math.round(target)),
      unit: kind === 'boolean' ? '' : unit.trim() || 'раз',
      color,
      icon,
      timeOfDay,
      scheduleDays,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div
        className="modal-backdrop fixed inset-0 bg-black/35 backdrop-blur-[3px] dark:bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="modal-panel relative z-10 flex max-h-[90dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[26px] bg-[var(--bg-surface)] shadow-[var(--shadow-modal)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <h2
            id="habit-modal-title"
            className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
          >
            {editingHabit ? 'Редактировать привычку' : 'Новая привычка'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="pressable hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {!editingHabit && (
            <div>
              <span className="block text-[12px] font-medium text-[var(--text-secondary)]">
                Быстрый шаблон
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl.draft)}
                    className="pressable hover-surface rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)]"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="habit-name-input"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Название
              </label>
              <input
                id="habit-name-input"
                type="text"
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Например, Прогулка после обеда"
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="habit-desc-input"
                className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Описание <span className="font-normal text-[var(--text-tertiary)]">(необязательно)</span>
              </label>
              <input
                id="habit-desc-input"
                type="text"
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Короткое напоминание, зачем это важно"
                className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* Kind toggle */}
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]">
              Формат
            </span>
            <div className="grid grid-cols-2 rounded-xl bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: 'boolean', label: 'Отметка «да / нет»' },
                  { id: 'counter', label: 'Счётчик с целью' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setKind(option.id)}
                  aria-pressed={kind === option.id}
                  className={`pressable rounded-lg py-2 text-[13px] font-medium ${
                    kind === option.id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {kind === 'counter' && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="habit-target-input"
                    className="mb-1 block text-[12px] text-[var(--text-secondary)]"
                  >
                    Цель в день
                  </label>
                  <input
                    id="habit-target-input"
                    type="number"
                    min={1}
                    max={999}
                    value={target}
                    onChange={(e) => setTarget(Number(e.target.value))}
                    className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[14px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="habit-unit-input"
                    className="mb-1 block text-[12px] text-[var(--text-secondary)]"
                  >
                    Единица
                  </label>
                  <input
                    id="habit-unit-input"
                    type="text"
                    maxLength={24}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="мин, стр., стак."
                    className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[14px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Schedule days */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[var(--text-primary)]">Дни недели</span>
              <div className="flex items-center gap-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => setScheduleDays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-[var(--accent)] hover:underline"
                >
                  Каждый день
                </button>
                <span className="opacity-30">/</span>
                <button
                  type="button"
                  onClick={() => setScheduleDays([1, 2, 3, 4, 5])}
                  className="text-[var(--accent)] hover:underline"
                >
                  Будни
                </button>
                <span className="opacity-30">/</span>
                <button
                  type="button"
                  onClick={() => setScheduleDays([0, 6])}
                  className="text-[var(--accent)] hover:underline"
                >
                  Выходные
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {MONDAY_FIRST_DAYS.map((day) => {
                const selected = scheduleDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={selected}
                    aria-label={day.label}
                    onClick={() => toggleDay(day.value)}
                    className={`pressable h-10 rounded-xl text-[13px] font-medium ${
                      selected
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time of day */}
          <div>
            <span className="mb-2 block text-[13px] font-medium text-[var(--text-primary)]">
              Время суток
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TIME_OF_DAY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={timeOfDay === opt.value}
                  onClick={() => setTimeOfDay(opt.value)}
                  className={`pressable rounded-full px-3.5 py-1.5 text-[13px] font-medium ${
                    timeOfDay === opt.value
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color & Icon */}
          <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
            <div>
              <span className="mb-2 block text-[13px] font-medium text-[var(--text-primary)]">
                Цвет
              </span>
              <div className="flex flex-wrap gap-2">
                {HABIT_COLOR_LIST.map((swatch) => {
                  const selected = color === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={swatch.label}
                      aria-pressed={selected}
                      onClick={() => setColor(swatch.id)}
                      className={`pressable h-8 w-8 rounded-full ${
                        selected ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]' : ''
                      }`}
                      style={{ backgroundColor: swatch.swatch }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[13px] font-medium text-[var(--text-primary)]">
                Иконка
              </span>
              <div className="grid grid-cols-8 gap-1.5">
                {HABIT_ICON_LIST.map((item) => {
                  const Icon = HABIT_ICON_COMPONENTS[item.name];
                  const selected = icon === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      aria-label={item.label}
                      aria-pressed={selected}
                      title={item.label}
                      onClick={() => setIcon(item.name)}
                      className={`pressable flex h-9 w-9 items-center justify-center rounded-xl ${
                        selected
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon size={17} weight={selected ? 'fill' : 'regular'} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="pressable hover-surface h-10 rounded-full bg-[var(--bg-subtle)] px-5 text-[14px] font-medium text-[var(--text-primary)]"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="pressable h-10 rounded-full bg-[var(--accent)] px-6 text-[14px] font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            {editingHabit ? 'Сохранить изменения' : 'Создать привычку'}
          </button>
        </div>
      </form>
    </div>
  );
}
