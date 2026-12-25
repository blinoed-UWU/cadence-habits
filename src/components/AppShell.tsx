import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ChartBar,
  CheckSquare,
  GearSix,
  Plus,
  Timer,
} from '@phosphor-icons/react';
import type { DaySummary, RhythmRank, ViewTab } from '../types/habit';
import { APP_VERSION } from '../lib/releases';

interface AppShellProps {
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  summary: DaySummary;
  rank: RhythmRank;
  onNewHabit: () => void;
  onBackToShowcase?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: ViewTab; label: string; Icon: typeof CheckSquare; keycap: string }[] = [
  { id: 'today', label: 'Сегодня', Icon: CheckSquare, keycap: '1' },
  { id: 'focus', label: 'Фокус', Icon: Timer, keycap: '2' },
  { id: 'insights', label: 'Прогресс', Icon: ChartBar, keycap: '3' },
  { id: 'manage', label: 'Настройки', Icon: GearSix, keycap: '4' },
];

export function BrandMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="14" cy="14" r="10.5" stroke="var(--border-strong)" strokeWidth="2.4" />
      <circle
        cx="14"
        cy="14"
        r="10.5"
        stroke="var(--accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="44 22"
        transform="rotate(-90 14 14)"
      />
      <circle
        cx="14"
        cy="14"
        r="5.5"
        stroke="var(--success)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="24 11"
        transform="rotate(-90 14 14)"
      />
    </svg>
  );
}

export function AppShell({
  activeTab,
  onChangeTab,
  summary,
  rank,
  onNewHabit,
  onBackToShowcase,
  children,
}: AppShellProps) {
  const isComplete = summary.scheduledCount > 0 && summary.completedCount === summary.scheduledCount;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] md:flex-row">
      {/* Desktop Left Rail (224px) */}
      <aside className="hidden w-[224px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-sidebar)] p-4 md:sticky md:top-0 md:flex md:h-dvh">
        {/* Wordmark */}
        <div className="flex h-9 items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <BrandMark size={20} />
            <span className="text-[15.5px] font-medium tracking-[-0.015em]">Cadence</span>
          </div>
          {onBackToShowcase && (
            <button
              type="button"
              onClick={onBackToShowcase}
              aria-label="На сайт обзора"
              title="На сайт обзора"
              className="pressable hover-bg flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={15} />
            </button>
          )}
        </div>

        {/* Navigation (36px rows, aligned 16px icons, 4px gap) */}
        <nav aria-label="Основная навигация" className="mt-6 flex-1 space-y-1">
          {NAV_ITEMS.map(({ id, label, Icon, keycap }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(id)}
                className={`pressable flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] font-medium ${
                  active
                    ? 'surface-active text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover-bg hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  size={16}
                  weight={active ? 'fill' : 'regular'}
                  className={`shrink-0 ${active ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'}`}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate text-left">{label}</span>
                <kbd className="keycap hidden lg:inline-block">{keycap}</kbd>
              </button>
            );
          })}
        </nav>

        {/* Bottom Rhythm Readout */}
        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <div className="px-1">
            <div className="flex items-baseline justify-between gap-2 text-[12px]">
              <span className="text-[var(--text-secondary)]">День</span>
              <span className="font-mono text-[11.5px] text-[var(--text-primary)]">
                {summary.completedCount}/{summary.scheduledCount}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
              <div
                className="h-full origin-left rounded-[2px] transition-[transform] duration-300 ease-out"
                style={{
                  transform: `scaleX(${summary.progressRatio})`,
                  backgroundColor: isComplete ? 'var(--success-fill)' : 'var(--accent)',
                }}
              />
            </div>
          </div>

          <div className="px-1">
            <div className="flex items-baseline justify-between gap-2 text-[12px]">
              <span className="truncate text-[var(--text-secondary)]">
                Ур. {rank.level} {rank.title}
              </span>
              <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                {rank.xp}
              </span>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
              <div
                className="h-full origin-left rounded-[2px] bg-[var(--text-secondary)] transition-[transform] duration-300 ease-out"
                style={{ transform: `scaleX(${rank.progress})` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onNewHabit}
            className="pressable flex h-9 w-full items-center justify-between rounded-[8px] bg-[var(--text-primary)] px-3 text-[13.5px] font-medium text-[var(--bg-canvas)] hover:opacity-92"
          >
            <span className="flex items-center gap-2">
              <Plus size={15} weight="bold" aria-hidden="true" />
              Новая привычка
            </span>
            <kbd className="font-mono text-[10px] opacity-55">N</kbd>
          </button>

          <p className="font-mono px-1 text-[10.5px] text-[var(--text-tertiary)]">
            v{APP_VERSION}
          </p>
        </div>
      </aside>

      {/* Mobile Compact Header (< 768px) */}
      <header className="safe-top sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-bar)] md:hidden">
        <div className="flex h-12 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            {onBackToShowcase && (
              <button
                type="button"
                onClick={onBackToShowcase}
                aria-label="На сайт обзора"
                className="pressable flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)]"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <BrandMark size={18} />
            <span className="text-[15px] font-medium">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Cadence'}
            </span>
          </div>

          <button
            type="button"
            onClick={onNewHabit}
            aria-label="Новая привычка"
            className="pressable flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--text-primary)] px-3 text-[13px] font-medium text-[var(--bg-canvas)]"
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>Добавить</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pt-5 pb-24 md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (< 768px) */}
      <nav
        aria-label="Мобильная навигация"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--bg-bar)] md:hidden"
      >
        <div className="grid h-14 grid-cols-4">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(id)}
                className={`pressable relative flex flex-col items-center justify-center gap-1 ${
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-b-[2px] bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={18}
                  weight={active ? 'fill' : 'regular'}
                  className={active ? 'text-[var(--accent)]' : ''}
                  aria-hidden="true"
                />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
