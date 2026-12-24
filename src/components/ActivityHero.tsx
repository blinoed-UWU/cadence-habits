import { motion } from 'motion/react';
import { CaretLeft, CaretRight, Fire, Snowflake } from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit } from '../types/habit';
import {
  addDays,
  formatHeaderDateRu,
  formatStreakRu,
  formatWeekdayShortRu,
  getWeekDaysMondayStart,
  parseISODate,
} from '../lib/dates';
import {
  getAverageRate,
  getBestActiveStreak,
  getDaySummary,
  getRemainingFreezesThisWeek,
  isDayFrozen,
} from '../lib/analytics';
import { SPRING_CALM, SPRING_SNAPPY } from '../lib/motion';
import { AnimatedNumber } from './AnimatedNumber';

interface ActivityHeroProps {
  habits: Habit[];
  completions: CompletionMap;
  freezes: FreezeMap;
  selectedDate: string;
  todayIso: string;
  onSelectDate: (iso: string) => void;
  onToggleFreeze: (iso: string) => void;
  layoutScope?: string;
}

export function ActivityHero({
  habits,
  completions,
  freezes,
  selectedDate,
  todayIso,
  onSelectDate,
  onToggleFreeze,
  layoutScope = 'app',
}: ActivityHeroProps) {
  const summary = getDaySummary(habits, completions, selectedDate);
  const weekDays = getWeekDaysMondayStart(selectedDate);
  const bestStreak = getBestActiveStreak(habits, completions, todayIso, freezes);
  const weekAverage = getAverageRate(habits, completions, todayIso, 7);
  const isToday = selectedDate === todayIso;
  const isFuture = selectedDate > todayIso;
  const frozenToday = isDayFrozen(freezes, selectedDate);
  const remainingFreezes = getRemainingFreezesThisWeek(freezes, selectedDate);

  const ringSize = 136;
  const strokeWidth = 11;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - summary.progressRatio);
  const ringColor = frozenToday
    ? 'var(--frost)'
    : summary.percentage >= 100
      ? 'var(--success)'
      : 'var(--accent)';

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
      className="surface-card relative overflow-hidden rounded-[26px] p-5 sm:p-7"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Title + Metrics */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[32px]">
              {heading}
            </h1>

            {!isToday && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onSelectDate(todayIso)}
                className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[12px] font-medium text-[var(--accent)]"
              >
                К сегодня
              </motion.button>
            )}

            {!isFuture && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onToggleFreeze(selectedDate)}
                aria-pressed={frozenToday}
                title={
                  frozenToday
                    ? 'Снять заморозку дня'
                    : `Заморозить день, чтобы сохранить серии (осталось ${remainingFreezes}/1 на неделе)`
                }
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  frozenToday
                    ? 'bg-[var(--frost-soft)] text-[var(--frost)] ring-1 ring-inset ring-[var(--frost)]/35'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Snowflake
                  size={13}
                  weight={frozenToday ? 'fill' : 'regular'}
                  aria-hidden="true"
                />
                <span>{frozenToday ? 'Заморожен' : `Заморозка (${remainingFreezes}/1)`}</span>
              </motion.button>
            )}
          </div>

          <p className="mt-1.5 text-[15px] text-[var(--text-secondary)]">
            {formatHeaderDateRu(selectedDate)}
            {isFuture ? ' · будущий день' : ''}
          </p>

          <dl className="mt-5 grid grid-cols-3 gap-3 sm:max-w-[420px] sm:gap-5">
            <div>
              <dt className="text-[12px] text-[var(--text-secondary)]">Выполнено</dt>
              <dd className="tabular-nums mt-0.5 whitespace-nowrap text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                <AnimatedNumber value={summary.completedCount} />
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
                  className={
                    bestStreak > 0 ? 'shrink-0 text-[#F59E0B]' : 'shrink-0 text-[var(--text-tertiary)]'
                  }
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
              <dd className="mt-0.5 whitespace-nowrap text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                <AnimatedNumber value={weekAverage} suffix="%" />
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
            <motion.div
              aria-hidden="true"
              animate={{
                opacity: summary.percentage >= 100 || frozenToday ? 0.24 : 0.1,
                scale: summary.percentage >= 100 ? 1.06 : 1,
              }}
              transition={SPRING_CALM}
              className="pointer-events-none absolute inset-4 rounded-full blur-2xl"
              style={{ backgroundColor: ringColor }}
            />
            <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} className="relative z-10">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth={strokeWidth}
              />
              <motion.circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset: dashOffset, stroke: ringColor }}
                transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
              <AnimatedNumber
                value={summary.percentage}
                suffix="%"
                className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)]"
              />
              <span className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                {frozenToday
                  ? 'день защищён'
                  : summary.scheduledCount === 0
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
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => onSelectDate(addDays(selectedDate, -7))}
            className="hover-surface flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Предыдущая неделя"
          >
            <CaretLeft size={16} weight="bold" />
          </motion.button>

          <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
            {weekDays.map((iso) => {
              const dayNum = parseISODate(iso).getDate();
              const daySummary = getDaySummary(habits, completions, iso);
              const isSelected = iso === selectedDate;
              const isCurrentDay = iso === todayIso;
              const isDayFuture = iso > todayIso;
              const isFrozen = isDayFrozen(freezes, iso);
              const miniSize = 26;
              const miniStroke = 2.6;
              const miniR = (miniSize - miniStroke) / 2;
              const miniC = 2 * Math.PI * miniR;
              const miniOffset = miniC * (1 - daySummary.progressRatio);
              const miniColor = isFrozen
                ? 'var(--frost)'
                : daySummary.percentage >= 100
                  ? 'var(--success)'
                  : 'var(--accent)';

              return (
                <motion.button
                  key={iso}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onSelectDate(iso)}
                  aria-pressed={isSelected}
                  aria-label={`${formatHeaderDateRu(iso)}: выполнено ${daySummary.completedCount} из ${daySummary.scheduledCount}${isFrozen ? ' (заморожен)' : ''}`}
                  className={`relative flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 transition-colors ${
                    isSelected
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover-surface'
                  } ${isDayFuture && !isSelected ? 'opacity-55' : ''}`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId={`${layoutScope}-week-pill`}
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-2xl bg-[var(--accent-soft)] ring-1 ring-inset ring-[var(--accent)]/35"
                    />
                  )}
                  <span
                    className={`relative z-10 text-[11px] font-medium ${
                      isFrozen
                        ? 'text-[var(--frost)]'
                        : isSelected || isCurrentDay
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {formatWeekdayShortRu(iso)}
                  </span>

                  <div className="relative z-10 flex h-[26px] w-[26px] items-center justify-center">
                    <svg width={miniSize} height={miniSize} viewBox={`0 0 ${miniSize} ${miniSize}`}>
                      <circle
                        cx={miniSize / 2}
                        cy={miniSize / 2}
                        r={miniR}
                        fill="none"
                        stroke="var(--ring-track)"
                        strokeWidth={miniStroke}
                      />
                      {((daySummary.scheduledCount > 0 && daySummary.progressRatio > 0) ||
                        isFrozen) && (
                        <circle
                          cx={miniSize / 2}
                          cy={miniSize / 2}
                          r={miniR}
                          fill="none"
                          stroke={miniColor}
                          strokeWidth={miniStroke}
                          strokeLinecap="round"
                          strokeDasharray={miniC}
                          strokeDashoffset={isFrozen ? 0 : miniOffset}
                          transform={`rotate(-90 ${miniSize / 2} ${miniSize / 2})`}
                          className="ring-progress"
                        />
                      )}
                    </svg>
                    <span
                      className={`tabular-nums absolute text-[11px] font-semibold leading-none ${
                        isFrozen
                          ? 'text-[var(--frost)]'
                          : isCurrentDay && !isSelected
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {dayNum}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => onSelectDate(addDays(selectedDate, 7))}
            className="hover-surface flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Следующая неделя"
          >
            <CaretRight size={16} weight="bold" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
