import { useState } from 'react';
import { Check, Plus, ShieldCheck } from '@phosphor-icons/react';
import type { HabitDraft } from '../types/habit';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';

interface OnboardingViewProps {
  onComplete: (drafts: HabitDraft[]) => void;
  onAddCustom: () => void;
}

const SUGGESTIONS: HabitDraft[] = [
  {
    name: 'Вода',
    description: 'Поддерживать водный баланс',
    kind: 'counter',
    target: 8,
    unit: 'стак.',
    color: 'blue',
    icon: 'Drop',
    timeOfDay: 'anytime',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Зарядка',
    description: '10–15 минут разминки',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'emerald',
    icon: 'Barbell',
    timeOfDay: 'morning',
    scheduleDays: [1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Чтение',
    description: 'Книга без телефона',
    kind: 'counter',
    target: 20,
    unit: 'мин',
    color: 'amber',
    icon: 'BookOpen',
    timeOfDay: 'evening',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Пробежка',
    description: 'Лёгкий бег или быстрый шаг',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'emerald',
    icon: 'SneakerMove',
    timeOfDay: 'morning',
    scheduleDays: [1, 3, 5],
  },
  {
    name: 'Английский',
    description: 'Слова, чтение или подкаст',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'teal',
    icon: 'Translate',
    timeOfDay: 'afternoon',
    scheduleDays: [1, 2, 3, 4, 5],
  },
  {
    name: 'Осознанность',
    description: 'Спокойное дыхание 10 минут',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'indigo',
    icon: 'Brain',
    timeOfDay: 'morning',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Сон до 23:30',
    description: 'Без экрана перед сном',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'indigo',
    icon: 'MoonStars',
    timeOfDay: 'evening',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Фокус-работа',
    description: 'Глубокая сессия без уведомлений',
    kind: 'counter',
    target: 25,
    unit: 'мин',
    color: 'blue',
    icon: 'Code',
    timeOfDay: 'afternoon',
    scheduleDays: [1, 2, 3, 4, 5],
  },
  {
    name: 'Дневник',
    description: 'Пара строк итогов дня',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'rose',
    icon: 'PencilSimple',
    timeOfDay: 'evening',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Без сахара',
    description: 'Без сладкого',
    kind: 'quit',
    target: 1,
    unit: '',
    color: 'emerald',
    icon: 'Leaf',
    timeOfDay: 'anytime',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    name: 'Без думскроллинга',
    description: 'Без ленты перед сном',
    kind: 'quit',
    target: 1,
    unit: '',
    color: 'indigo',
    icon: 'MoonStars',
    timeOfDay: 'evening',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  },
];

export function OnboardingView({ onComplete, onAddCustom }: OnboardingViewProps) {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (name: string) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleStart = () => {
    const drafts = SUGGESTIONS.filter((s) => selected.includes(s.name));
    onComplete(drafts);
  };

  return (
    <div className="safe-top safe-bottom flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-5 py-10">
        {/* Brand */}
        <div className="mb-8 flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <circle cx="14" cy="14" r="11" stroke="var(--ring-track)" strokeWidth="2.8" />
            <circle
              cx="14"
              cy="14"
              r="11"
              stroke="var(--accent)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray="52 18"
              transform="rotate(-90 14 14)"
            />
            <circle
              cx="14"
              cy="14"
              r="6"
              stroke="var(--success)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="28 10"
              transform="rotate(-90 14 14)"
            />
          </svg>
          <span className="text-[16px] font-semibold tracking-[-0.02em]">Cadence</span>
        </div>

        <h1 className="text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[34px]">
          Соберите свой день
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
          Выберите привычки, с которых хотите начать — ничего не добавлено заранее. Остальное
          всегда можно настроить позже.
        </p>

        {/* Optional Chips (0 pre-selected!) */}
        <div className="mt-7 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SUGGESTIONS.map((item) => {
            const Icon = HABIT_ICON_COMPONENTS[item.icon];
            const color = HABIT_COLORS[item.color];
            const isSelected = selected.includes(item.name);
            return (
              <button
                key={item.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggle(item.name)}
                className={`pressable flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--bg-surface)] hover-bg'
                }`}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: isSelected ? color.swatch : 'var(--bg-subtle)',
                    color: isSelected ? '#ffffff' : color.swatch,
                  }}
                  aria-hidden="true"
                >
                  {isSelected ? (
                    <Check size={17} weight="bold" />
                  ) : item.kind === 'quit' ? (
                    <ShieldCheck size={18} weight="duotone" />
                  ) : (
                    <Icon size={18} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium text-[var(--text-primary)]">
                    {item.name}
                  </span>
                  <span className="block truncate text-[12px] text-[var(--text-secondary)]">
                    {item.kind === 'counter'
                      ? `${item.target} ${item.unit}`
                      : item.kind === 'quit'
                        ? `Отказ · ${item.description}`
                        : item.description}
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onAddCustom}
            className="pressable hover-bg flex items-center gap-3 rounded-2xl border border-dashed border-[var(--border-strong)] bg-transparent px-3.5 py-3 text-left"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              aria-hidden="true"
            >
              <Plus size={18} weight="bold" />
            </span>
            <span className="text-[14.5px] font-medium text-[var(--text-primary)]">
              Своя привычка
            </span>
          </button>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={handleStart}
            className="pressable h-12 flex-1 rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            {selected.length > 0 ? `Начать (${selected.length})` : 'Начать с чистого листа'}
          </button>
        </div>
      </div>
    </div>
  );
}
