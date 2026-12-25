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

export function HabitModal({ open, editingHabit, onClose, onSubmit }: HabitModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<HabitKind>('boolean');
  const [target, setTarget] = useState<number>(8);
  const [unit, setUnit] = useState<string>('стак.');
  const [color, setColor] = useState<HabitColor>('amber');
  const [icon, setIcon] = useState<HabitIconName>('Sparkle');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [scheduleDays, setScheduleDays] = useState<WeekdayIndex[]>([0, 1, 2, 3, 4, 5, 6]);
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
      setColor('amber');
      setIcon('Sparkle');
      setTimeOfDay('morning');
      setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
    }
    setError(null);
  }, [open, editingHabit]);

  if (!open) return null;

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
      setError('Цель должна быть не меньше 1.');
      return;
    }
    onSubmit({
      name: trimmed,
      description: description.trim(),
      kind,
      target: kind === 'counter' ? Math.min(999, Math.round(target)) : 1,
      unit: kind === 'counter' ? unit.trim() || 'раз' : '',
      color,
      icon,
      timeOfDay,
      scheduleDays,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="backdrop-enter fixed inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="modal-enter card-elevated relative z-10 flex max-h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-[16px]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-[16px] font-medium">
            {editingHabit ? 'Редактировать привычку' : 'Новая привычка'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <p role="alert" className="rounded-[8px] border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-[13px] text-[var(--danger)]">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="m-name" className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              Название
            </label>
            <input
              id="m-name"
              type="text"
              autoFocus
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Прогулка 20 минут"
              className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[14px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="m-desc" className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              Заметка <span className="font-normal text-[var(--text-tertiary)]">(необязательно)</span>
            </label>
            <input
              id="m-desc"
              type="text"
              maxLength={220}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Короткое напоминание"
              className="h-10 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[14px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              Формат
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-canvas)] p-1">
              {(
                [
                  { id: 'boolean', label: 'Да / нет' },
                  { id: 'counter', label: 'Счётчик' },
                  { id: 'quit', label: 'Отказ' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKind(opt.id)}
                  className={`pressable h-8 rounded-[6px] text-[13px] font-medium ${
                    kind === opt.id
                      ? 'surface-active text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {kind === 'quit' && (
              <p className="mt-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] text-[var(--text-secondary)]">
                Отмечайте каждый чистый день без срыва.
              </p>
            )}
            {kind === 'counter' && (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={target}
                  onChange={(e) => setTarget(Number(e.target.value))}
                  aria-label="Цель"
                  className="font-mono h-10 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[13.5px]"
                />
                <input
                  type="text"
                  maxLength={24}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="мин, стр., стак."
                  aria-label="Единица"
                  className="h-10 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[14px]"
                />
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <span className="font-medium text-[var(--text-secondary)]">Дни недели</span>
              <div className="flex gap-3 text-[12px] text-[var(--accent)]">
                <button type="button" onClick={() => setScheduleDays([0, 1, 2, 3, 4, 5, 6])}>Все</button>
                <button type="button" onClick={() => setScheduleDays([1, 2, 3, 4, 5])}>Будни</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {MONDAY_FIRST_DAYS.map((d) => {
                const active = scheduleDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    aria-pressed={active}
                    className={`pressable h-9 rounded-[8px] border text-[12.5px] font-medium ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              Время суток
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TIME_OF_DAY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTimeOfDay(opt.value)}
                  className={`pressable h-8 rounded-[8px] border px-3 text-[12.5px] font-medium ${
                    timeOfDay === opt.value
                      ? 'surface-active border-[var(--border-strong)] text-[var(--text-primary)]'
                      : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {HABIT_COLOR_LIST.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                aria-label={swatch.label}
                onClick={() => setColor(swatch.id)}
                className={`pressable h-7 w-7 rounded-[8px] ${
                  color === swatch.id ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-elevated)]' : ''
                }`}
                style={{ backgroundColor: swatch.swatch }}
              />
            ))}
          </div>

          <div className="grid grid-cols-8 gap-1">
            {HABIT_ICON_LIST.map((item) => {
              const Icon = HABIT_ICON_COMPONENTS[item.name];
              const active = icon === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-label={item.label}
                  onClick={() => setIcon(item.name)}
                  className={`pressable flex h-9 w-9 items-center justify-center rounded-[8px] border ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent bg-[var(--bg-canvas)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={16} weight={active ? 'fill' : 'regular'} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="pressable hover-bg h-9 rounded-[8px] border border-[var(--border)] bg-[var(--bg-canvas)] px-4 text-[13.5px] font-medium"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="pressable h-9 rounded-[8px] bg-[var(--text-primary)] px-5 text-[13.5px] font-medium text-[var(--bg-canvas)] hover:opacity-92"
          >
            {editingHabit ? 'Сохранить' : 'Создать'}
          </button>
        </div>
      </form>
    </div>
  );
}
