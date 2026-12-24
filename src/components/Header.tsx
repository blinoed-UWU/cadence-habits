import { motion } from 'motion/react';
import {
  ArrowLeft,
  Moon,
  Plus,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
} from '@phosphor-icons/react';
import type { ViewTab } from '../types/habit';
import { SPRING_SNAPPY } from '../lib/motion';

interface HeaderProps {
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onNewHabit: () => void;
  onBackToShowcase?: () => void;
  embedded?: boolean;
  layoutScope?: string;
}

const TABS: { id: ViewTab; label: string }[] = [
  { id: 'today', label: 'Сегодня' },
  { id: 'focus', label: 'Фокус' },
  { id: 'insights', label: 'Аналитика' },
  { id: 'manage', label: 'Привычки' },
];

export function Header({
  activeTab,
  onChangeTab,
  isDark,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  onNewHabit,
  onBackToShowcase,
  embedded = false,
  layoutScope = 'app',
}: HeaderProps) {
  return (
    <header
      className={`apple-glass z-30 border-b border-[var(--border-hairline)] ${
        embedded ? 'sticky top-0' : 'sticky top-0'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[980px] items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-6">
        {/* Brand */}
        <div className="flex shrink-0 items-center gap-1.5">
          {onBackToShowcase && !embedded && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onBackToShowcase}
              className="hover-surface mr-0.5 flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="На страницу обзора и загрузки"
              title="Обзор и загрузка"
            >
              <ArrowLeft size={16} weight="bold" />
            </motion.button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onChangeTab('today')}
            className="flex shrink-0 items-center gap-2 rounded-lg py-1 pr-1.5 text-left"
            aria-label="Cadence — на главную"
          >
            <svg
              width="23"
              height="23"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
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
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Cadence
            </span>
          </motion.button>
        </div>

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
                className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${layoutScope}-tab-pill-desktop`}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[var(--bg-elevated)] shadow-[0_1px_4px_rgba(0,0,0,0.14)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleSound}
            className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
            aria-label={soundEnabled ? 'Выключить звуки' : 'Включить звуки'}
            title={soundEnabled ? 'Тихие звуки включены' : 'Звуки выключены'}
          >
            {soundEnabled ? <SpeakerHigh size={17} /> : <SpeakerSlash size={17} />}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleTheme}
            className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
            aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={isDark ? 'Светлая тема (D)' : 'Тёмная тема (D)'}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onNewHabit}
            className="flex h-8 items-center gap-1 rounded-full bg-[var(--accent)] px-3 text-[12.5px] font-medium whitespace-nowrap text-white hover:bg-[var(--accent-hover)] sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-[13px]"
            title="Новая привычка (N)"
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>Новая</span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Segmented Control */}
      <div className="px-3.5 pb-2.5 sm:hidden">
        <nav
          aria-label="Мобильная навигация"
          className="grid grid-cols-4 rounded-full bg-[var(--bg-subtle)] p-[3px]"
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
                className={`relative rounded-full py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${layoutScope}-tab-pill-mobile`}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[var(--bg-elevated)] shadow-[0_1px_3px_rgba(0,0,0,0.14)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
