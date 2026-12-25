import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ChartBar,
  CheckCircle,
  Gear,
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

const NAV_ITEMS: { id: ViewTab; label: string; Icon: typeof CheckCircle }[] = [
  { id: 'today', label: 'Сегодня', Icon: CheckCircle },
  { id: 'focus', label: 'Фокус', Icon: Timer },
  { id: 'insights', label: 'Прогресс', Icon: ChartBar },
  { id: 'manage', label: 'Настройки', Icon: Gear },
];

export function AppShell({
  activeTab,
  onChangeTab,
  summary,
  rank,
  onNewHabit,
  onBackToShowcase,
  children,
}: AppShellProps) {
  const ringSize = 40;
  const stroke = 3.5;
  const radius = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - summary.progressRatio);
  const ringColor = summary.percentage >= 100 && summary.scheduledCount > 0 ? 'var(--success-fill)' : 'var(--accent)';

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] md:flex-row">
      {/* Desktop Sidebar (PC >= 768px) */}
      <aside className="hidden w-[236px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-sidebar)] p-4 md:sticky md:top-0 md:flex md:h-dvh">
        {/* Brand */}
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-2.5">
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="var(--ring-track)" strokeWidth="3" />
              <circle
                cx="14"
                cy="14"
                r="11"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="52 18"
                transform="rotate(-90 14 14)"
              />
              <circle
                cx="14"
                cy="14"
                r="6"
                stroke="var(--success-fill)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="28 10"
                transform="rotate(-90 14 14)"
              />
            </svg>
            <span className="text-[15.5px] font-semibold tracking-[-0.02em]">Cadence</span>
          </div>
          {onBackToShowcase && (
            <button
              type="button"
              onClick={onBackToShowcase}
              aria-label="На страницу обзора"
              title="Обзор и загрузка"
              className="pressable hover-bg flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={15} weight="bold" />
            </button>
          )}
        </div>

        {/* Compact Daily Ring Card */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3">
          <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} className="shrink-0">
            <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
            {summary.progressRatio > 0 && (
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                className="ring-progress"
              />
            )}
          </svg>
          <div className="min-w-0">
            <p className="tabular-nums text-[15px] font-semibold leading-tight text-[var(--text-primary)]">
              {summary.percentage}%
            </p>
            <p className="tabular-nums text-[12px] text-[var(--text-secondary)]">
              {summary.completedCount} из {summary.scheduledCount} сегодня
            </p>
          </div>
        </div>

        {/* Compact Rank & XP Bar */}
        <div className="mt-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5">
          <div className="flex items-baseline justify-between gap-2 text-[11.5px]">
            <span className="truncate font-semibold text-[var(--text-primary)]">
              Ур. {rank.level} · {rank.title}
            </span>
            <span className="tabular-nums text-[var(--text-tertiary)]">{rank.xp} XP</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
              style={{ width: `${Math.round(rank.progress * 100)}%` }}
            />
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Основная навигация" className="mt-5 flex-1 space-y-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(id)}
                className={`pressable flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover-bg hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  size={18}
                  weight={active ? 'fill' : 'regular'}
                  className={active ? 'text-[var(--accent)]' : ''}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <button
          type="button"
          onClick={onNewHabit}
          className="pressable flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] text-[13.5px] font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          <Plus size={15} weight="bold" aria-hidden="true" />
          <span>Новая привычка</span>
        </button>

        <p className="mt-3 px-2 text-center text-[11.5px] text-[var(--text-tertiary)]">
          Cadence v{APP_VERSION}
        </p>
      </aside>

      {/* Mobile Compact Header (< 768px) */}
      <header className="safe-top sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-bar)] md:hidden">
        <div className="flex h-[52px] items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            {onBackToShowcase && (
              <button
                type="button"
                onClick={onBackToShowcase}
                aria-label="На страницу обзора"
                className="pressable flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <ArrowLeft size={17} weight="bold" />
              </button>
            )}
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="var(--ring-track)" strokeWidth="3.2" />
              <circle
                cx="14"
                cy="14"
                r="11"
                stroke={ringColor}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="52 18"
                transform="rotate(-90 14 14)"
              />
            </svg>
            <span className="text-[15px] font-semibold tracking-[-0.015em]">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Cadence'}
            </span>
          </div>

          <button
            type="button"
            onClick={onNewHabit}
            aria-label="Новая привычка"
            className="pressable flex h-9 items-center gap-1 rounded-full bg-[var(--accent)] px-3 text-[13px] font-semibold text-white"
          >
            <Plus size={15} weight="bold" aria-hidden="true" />
            <span>Добавить</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 pt-4 pb-24 md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>

      {/* Mobile Solid Bottom Tab Bar (< 768px) — zero blur lag, zero overlap */}
      <nav
        aria-label="Мобильная навигация"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--bg-bar)] md:hidden"
      >
        <div className="grid h-[58px] grid-cols-4">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(id)}
                className={`pressable flex flex-col items-center justify-center gap-0.5 ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon size={21} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                <span className="text-[10.5px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
