import { CaretLeft, CaretRight, Fire } from '@phosphor-icons/react';
import type { CompletionMap, Habit } from '../types/habit';
import {
  addDays,
  formatHeaderDateRu,
  formatStreakRu,
  formatWeekdayShortRu,
  getWeekDaysMondayStart,
  parseISODate,
} from '../lib/dates';
import { getAverageRate, getBestActiveStreak, getDaySummary } from '../lib/analytics';

interface ActivityHeroProps {
  habits: Habit[];
  completions: CompletionMap;
  selectedDate: string;
  todayIso: string;
  onSelectDate: (iso: string) => void;
}

export function ActivityHero({
  habits,
  completions,
  selectedDate,
  todayIso,
  onSelectDate,
}: ActivityHeroProps) {
  const summary = getDaySummary(habits, completions, selectedDate);
  const weekDays = getWeekDaysMondayStart(selectedDate);
  const bestStreak = getBestActiveStreak(habits, completions, todayIso);
  const weekAverage = getAverageRate(habits, completions, todayIso, 7);
  const isToday = selectedDate === todayIso;
  const isFuture = selectedDate > todayIso;

  const ringSize = 132;
  const strokeWidth = 11;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - summary.progressRatio);
  const ringColor = summary.percentage >= 100 ? 'var(--success)' : 'var(--accent)';

  const heading = isToday
    ? 'Сегодня'
    : selectedDate === addDays(todayIso, -1)
      ? 'Вчера'
      : selectedDate === addDays(todayIso, 1)
        ? 'Завтра'
        : formatWeekdayShortRu(selectedDate);

  return (
    <section
      aria-label="Сводка дня"
      className="surface-card rounded-[24px] p-5 sm:p-7"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Title + Metrics */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[32px]">
              {heading}
            </h1>
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayIso)}
                className="pressable rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-medium text-[var(--accent)]"
              >
                К сегодня
              </button>
            )}
          </div>
          <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
            {formatHeaderDateRu(selectedDate)}
            {isFuture ? ' · будущий день' : ''}
          </p>

          <dl className="mt-5 grid grid-cols-3 gap-3 sm:max-w-[400px] sm:gap-5">
            <div>
              <dt className="text-[12px] text-[var(--text-secondary)]">Выполнено</dt>
              <dd className="tabular-nums mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                {summary.completedCount}
                <span className="text-[14px] font-normal text-[var(--text-secondary)]">
                  {' '}
                  / {summary.scheduledCount}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[var(--text-secondary)]">Лучшая серия</dt>
              <dd className="tabular-nums mt-0.5 flex items-center gap-1 whitespace-nowrap text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                <Fire
                  size={16}
                  weight="fill"
                  className={bestStreak > 0 ? 'shrink-0 text-[#F59E0B]' : 'shrink-0 text-[var(--text-tertiary)]'}
                  aria-hidden="true"
                />
                <span className="sm:hidden">{bestStreak} дн.</span>
                <span className="hidden sm:inline">
                  {bestStreak > 0 ? formatStreakRu(bestStreak) : '0 дн.'}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[var(--text-secondary)]">За 7 дней</dt>
              <dd className="tabular-nums mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                {weekAverage}%
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Signature Activity Ring */}
        <div className="flex shrink-0 items-center justify-center sm:justify-end">
          <div
            className="relative flex items-center justify-center"
            style={{ width: ringSize, height: ringSize }}
            role="img"
            aria-label={`Прогресс дня: ${summary.percentage}% (${summary.completedCount} из ${summary.scheduledCount})`}
          >
            <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                className="ring-progress"
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)]">
                {summary.percentage}%
              </span>
              <span className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                {summary.scheduledCount === 0
                  ? 'Выходной'
                  : summary.percentage >= 100
                    ? 'Цель закрыта'
                    : 'прогресс дня'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Week Strip */}
      <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -7))}
            className="pressable hover-surface flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Предыдущая неделя"
          >
            <CaretLeft size={16} weight="bold" />
          </button>

          <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
            {weekDays.map((iso) => {
              const dayNum = parseISODate(iso).getDate();
              const daySummary = getDaySummary(habits, completions, iso);
              const isSelected = iso === selectedDate;
              const isCurrentDay = iso === todayIso;
              const isDayFuture = iso > todayIso;
              const miniSize = 26;
              const miniStroke = 2.6;
              const miniR = (miniSize - miniStroke) / 2;
              const miniC = 2 * Math.PI * miniR;
              const miniOffset = miniC * (1 - daySummary.progressRatio);
              const miniColor =
                daySummary.percentage >= 100
                  ? 'var(--success)'
                  : isSelected
                    ? 'var(--accent)'
                    : 'var(--accent)';

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onSelectDate(iso)}
                  aria-pressed={isSelected}
                  aria-label={`${formatHeaderDateRu(iso)}: выполнено ${daySummary.completedCount} из ${daySummary.scheduledCount}`}
                  className={`pressable flex flex-col items-center gap-1.5 rounded-2xl py-2.5 px-1 ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-inset ring-[var(--accent)]/35'
                      : 'text-[var(--text-secondary)] hover-surface'
                  } ${isDayFuture && !isSelected ? 'opacity-55' : ''}`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isSelected || isCurrentDay
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {formatWeekdayShortRu(iso)}
                  </span>

                  <div className="relative flex h-[26px] w-[26px] items-center justify-center">
                    <svg width={miniSize} height={miniSize} viewBox={`0 0 ${miniSize} ${miniSize}`}>
                      <circle
                        cx={miniSize / 2}
                        cy={miniSize / 2}
                        r={miniR}
                        fill="none"
                        stroke="var(--ring-track)"
                        strokeWidth={miniStroke}
                      />
                      {daySummary.scheduledCount > 0 && daySummary.progressRatio > 0 && (
                        <circle
                          cx={miniSize / 2}
                          cy={miniSize / 2}
                          r={miniR}
                          fill="none"
                          stroke={miniColor}
                          strokeWidth={miniStroke}
                          strokeLinecap="round"
                          strokeDasharray={miniC}
                          strokeDashoffset={miniOffset}
                          transform={`rotate(-90 ${miniSize / 2} ${miniSize / 2})`}
                          className="ring-progress"
                        />
                      )}
                    </svg>
                    <span
                      className={`tabular-nums absolute text-[11px] font-semibold leading-none ${
                        isSelected
                          ? 'text-[var(--text-primary)]'
                          : isCurrentDay
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {dayNum}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 7))}
            className="pressable hover-surface flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Следующая неделя"
          >
            <CaretRight size={16} weight="bold" />
          </button>
        </div>
      </div>
    </section>
  );
}
