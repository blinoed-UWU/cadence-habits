import { useState } from 'react';
import { Check, Plus, ShieldCheck } from '@phosphor-icons/react';
import type { HabitDraft } from '../types/habit';
import { HABIT_COLORS } from '../lib/theme';
import { BrandMark } from './AppShell';

interface OnboardingViewProps {
  onComplete: (drafts: HabitDraft[]) => void;
  onAddCustom: () => void;
}

const SUGGESTIONS: HabitDraft[] = [
  {
    name: 'Вода',
    description: 'Водный баланс',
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
    description: 'Лёгкий бег или шаг',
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
    description: 'Слова или подкаст',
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
    description: 'Дыхание 10 минут',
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
    description: 'Сессия без уведомлений',
    kind: 'counter',
    target: 25,
    unit: 'мин',
    color: 'blue',
    icon: 'Code',
    timeOfDay: 'afternoon',
    scheduleDays: [1, 2, 3, 4, 5],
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
      <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center px-5 py-10">
        <div className="mb-8 flex items-center gap-2.5">
          <BrandMark size={22} />
          <span className="text-[16px] font-medium tracking-[-0.015em]">Cadence</span>
        </div>

        <h1 className="text-[30px] font-medium leading-[1.12] tracking-[-0.025em] sm:text-[36px]">
          Соберите свой день
        </h1>
        <p className="mt-2.5 max-w-[46ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">
          Выберите привычки, с которых хотите начать. Ничего не добавлено заранее, список всегда можно изменить.
        </p>

        {/* Clean Ruled 2-column Checklist (0 pre-selected) */}
        <div className="card mt-7 overflow-hidden rounded-[12px]">
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-x">
            {SUGGESTIONS.map((item) => {
              const color = HABIT_COLORS[item.color];
              const isSelected = selected.includes(item.name);
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggle(item.name)}
                  className={`pressable flex min-h-[58px] items-center gap-3 px-4 py-3 text-left ${
                    isSelected ? 'bg-[var(--bg-elevated)]' : 'hover-bg'
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border transition-colors"
                    style={{
                      backgroundColor: isSelected ? color.swatch : 'transparent',
                      borderColor: isSelected
                        ? color.swatch
                        : item.kind === 'quit'
                          ? color.swatch
                          : 'var(--border-strong)',
                    }}
                    aria-hidden="true"
                  >
                    {isSelected ? (
                      <Check size={14} weight="bold" className="text-[#10100F]" />
                    ) : item.kind === 'quit' ? (
                      <ShieldCheck size={13} style={{ color: color.swatch }} />
                    ) : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-[var(--text-primary)]">
                      {item.name}
                    </span>
                    <span className="block truncate text-[12px] text-[var(--text-tertiary)]">
                      {item.kind === 'counter'
                        ? `${item.target} ${item.unit}`
                        : item.kind === 'quit'
                          ? `Отказ / ${item.description}`
                          : item.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAddCustom}
            className="pressable flex h-12 w-full items-center gap-3 border-t border-[var(--border)] px-4 text-left text-[14px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-[6px] border border-dashed border-[var(--border-strong)]">
              <Plus size={13} weight="bold" />
            </span>
            <span>Создать свою привычку</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleStart}
          className="pressable mt-6 h-11 w-full rounded-[8px] bg-[var(--text-primary)] px-6 text-[14.5px] font-medium text-[var(--bg-canvas)] hover:opacity-92 sm:w-auto sm:self-start"
        >
          {selected.length > 0 ? `Начать (${selected.length})` : 'Начать с чистого листа'}
        </button>
      </div>
    </div>
  );
}
