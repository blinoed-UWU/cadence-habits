import { Moon, Plus, Sun } from '@phosphor-icons/react';
import type { ViewTab } from '../types/habit';

interface HeaderProps {
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onNewHabit: () => void;
}

const TABS: { id: ViewTab; label: string }[] = [
  { id: 'today', label: 'Сегодня' },
  { id: 'insights', label: 'Аналитика' },
  { id: 'manage', label: 'Привычки' },
];

export function Header({
  activeTab,
  onChangeTab,
  isDark,
  onToggleTheme,
  onNewHabit,
}: HeaderProps) {
  return (
    <header className="apple-glass sticky top-0 z-30 border-b border-[var(--border-hairline)]">
      <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onChangeTab('today')}
          className="pressable flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-2 text-left"
          aria-label="Cadence — на главную"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle
              cx="14"
              cy="14"
              r="11"
              stroke="var(--ring-track)"
              strokeWidth="2.8"
            />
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
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Cadence
          </span>
        </button>

        {/* Desktop Segmented Control */}
        <nav
          aria-label="Основная навигация"
          className="hidden items-center rounded-full bg-[var(--bg-subtle)] p-[3px] sm:flex"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`pressable rounded-full px-3.5 py-1 text-[13px] font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="pressable hover-surface flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={isDark ? 'Светлая тема (D)' : 'Тёмная тема (D)'}
          >
            {isDark ? <Sun size={18} weight="regular" /> : <Moon size={18} weight="regular" />}
          </button>

          <button
            type="button"
            onClick={onNewHabit}
            className="pressable flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
            title="Новая привычка (N)"
          >
            <Plus size={15} weight="bold" aria-hidden="true" />
            <span>Новая</span>
          </button>
        </div>
      </div>

      {/* Mobile Segmented Control */}
      <div className="px-4 pb-2.5 sm:hidden">
        <nav
          aria-label="Мобильная навигация"
          className="grid grid-cols-3 rounded-full bg-[var(--bg-subtle)] p-[3px]"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`pressable rounded-full py-1.5 text-[13px] font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
