import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck,
  Fire,
  Lightning,
  Medal,
  Smiley,
  Snowflake,
  Target,
  Trophy,
} from '@phosphor-icons/react';
import type { CompletionMap, FreezeMap, Habit, HeatmapCell, Milestone, MoodMap } from '../types/habit';
import {
  getActiveHabits,
  getAverageRate,
  getBestActiveStreak,
  getCompletionRate,
  getCurrentStreak,
  getDailyMomentum,
  getHeatmapData,
  getMilestones,
  getMoodInsights,
  getTotalCheckinsAllHabits,
} from '../lib/analytics';
import { formatMonthShortRu, formatShortDayRu, formatStreakRu, getLastNDays } from '../lib/dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from '../lib/theme';
import { EASE_OUT_CALM, SPRING_CALM } from '../lib/motion';
import { AnimatedNumber } from './AnimatedNumber';

interface InsightsViewProps {
  habits: Habit[];
  completions: CompletionMap;
  moods: MoodMap;
  freezes: FreezeMap;
  todayIso: string;
  isDark: boolean;
  onOpenDetail: (habitId: string) => void;
}

const WEEKDAY_AXIS = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'];

const MILESTONE_ICONS = {
  Fire,
  CalendarCheck,
  Trophy,
  Target,
  Medal,
  Lightning,
};

const MOOD_COLORS: Record<number, string> = {
  1: '#FF5B57',
  2: '#F59E0B',
  3: '#939AA8',
  4: '#4C9AFF',
  5: '#34D399',
};

function getHeatColor(
  level: HeatmapCell['level'],
  isFuture: boolean,
  isDark: boolean,
  frozen?: boolean
): string {
  if (isFuture) return 'transparent';
  if (frozen) return isDark ? 'rgba(86, 204, 242, 0.55)' : 'rgba(14, 165, 233, 0.55)';
  if (level === 0) return 'var(--ring-track)';
  if (isDark) {
    if (level === 1) return 'rgba(52, 211, 153, 0.24)';
    if (level === 2) return 'rgba(52, 211, 153, 0.45)';
    if (level === 3) return 'rgba(52, 211, 153, 0.72)';
    return '#34D399';
  }
  if (level === 1) return 'rgba(34, 197, 94, 0.22)';
  if (level === 2) return 'rgba(34, 197, 94, 0.45)';
  if (level === 3) return 'rgba(34, 197, 94, 0.72)';
  return '#16A34A';
}

export function InsightsView({
  habits,
  completions,
  moods,
  freezes,
  todayIso,
  isDark,
  onOpenDetail,
}: InsightsViewProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const active = getActiveHabits(habits);
  const avg7 = getAverageRate(habits, completions, todayIso, 7);
  const avg30 = getAverageRate(habits, completions, todayIso, 30);
  const bestStreak = getBestActiveStreak(habits, completions, todayIso, freezes);
  const totalCheckins = getTotalCheckinsAllHabits(habits, completions);
  const heatmap = getHeatmapData(habits, completions, todayIso, 16, freezes);
  const momentum = getDailyMomentum(habits, completions, todayIso, 14, freezes);
  const moodInsights = getMoodInsights(habits, completions, moods, todayIso, 30);
  const recentMoodDays = getLastNDays(todayIso, 14);
  const milestones: Milestone[] = getMilestones(habits, completions, todayIso, freezes);

  const habitStats = active
    .map((habit) => ({
      habit,
      rate30: getCompletionRate(habit, completions, todayIso, 30),
      streak: getCurrentStreak(habit, completions, todayIso, 365, freezes),
    }))
    .sort((a, b) => b.rate30 - a.rate30);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--text-primary)] sm:text-[32px]">
          Аналитика
        </h1>
        <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
          Ритм, регулярность, настроение и динамика за последние недели
        </p>
      </div>

      {/* 4 KPI tiles */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="Ключевые показатели">
        {[
          { label: 'За 7 дней', value: avg7, suffix: '%' },
          { label: 'За 30 дней', value: avg30, suffix: '%' },
          { label: 'Лучшая серия', value: bestStreak, suffix: ' дн.' },
          { label: 'Всего отметок', value: totalCheckins, suffix: '' },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_CALM, delay: idx * 0.045 }}
            className="surface-card rounded-[22px] p-4 sm:p-5"
          >
            <p className="text-[12.5px] text-[var(--text-secondary)]">{kpi.label}</p>
            <p className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
              <AnimatedNumber value={kpi.value} suffix={kpi.suffix} />
            </p>
          </motion.div>
        ))}
      </section>

      {/* Mood & Rhythm Insight */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"
              aria-hidden="true"
            >
              <Smiley size={19} weight="fill" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Настроение и ритм
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {moodInsights.recordedDays === 0
                  ? 'Отмечайте настроение на вкладке «Сегодня», чтобы увидеть связь'
                  : `Записано дней за месяц: ${moodInsights.recordedDays}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[13px]">
            <div className="text-right">
              <span className="block text-[11.5px] text-[var(--text-secondary)]">Хороший день</span>
              <span className="tabular-nums font-semibold text-[var(--success-text)]">
                {moodInsights.highMoodRate !== null ? `${moodInsights.highMoodRate}%` : '—'}
              </span>
            </div>
            <div className="h-7 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div className="text-right">
              <span className="block text-[11.5px] text-[var(--text-secondary)]">Спокойный / усталый</span>
              <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                {moodInsights.lowMoodRate !== null ? `${moodInsights.lowMoodRate}%` : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-14 gap-1.5 sm:gap-2">
          {recentMoodDays.map((iso) => {
            const mood = moods[iso];
            return (
              <div key={iso} className="flex flex-col items-center gap-1.5" title={`${formatShortDayRu(iso)}: ${mood ? `уровень ${mood}/5` : 'не отмечено'}`}>
                <span
                  className="h-5 w-full rounded-md transition-colors"
                  style={{
                    backgroundColor: mood ? MOOD_COLORS[mood] : 'var(--ring-track)',
                    opacity: mood ? 0.9 : 0.6,
                  }}
                />
                <span className="tabular-nums text-[9.5px] text-[var(--text-tertiary)]">
                  {formatShortDayRu(iso).split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 16-week contribution heatmap */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Тепловая карта за 16 недель
          </h2>
          <p className="min-h-[18px] text-[12.5px] text-[var(--text-secondary)]">
            {hoveredCell && hoveredCell.isoDate <= todayIso ? (
              <span className="tabular-nums">
                {formatShortDayRu(hoveredCell.isoDate)}:{' '}
                {hoveredCell.frozen
                  ? 'замороженный день'
                  : `${hoveredCell.completedCount} из ${hoveredCell.scheduledCount} (${Math.round(hoveredCell.ratio * 100)}%)`}
              </span>
            ) : (
              'Наведите на клетку, чтобы увидеть детали'
            )}
          </p>
        </div>

        <div className="heatmap-scroll mt-5 overflow-x-auto pb-2">
          <div className="inline-flex min-w-full flex-col gap-1.5">
            <div className="flex pl-7">
              {heatmap.map((col, idx) => {
                const firstDay = col[0].isoDate;
                const prevFirstDay = idx > 0 ? heatmap[idx - 1][0].isoDate : null;
                const showMonth =
                  idx === 0 ||
                  (prevFirstDay !== null &&
                    formatMonthShortRu(firstDay) !== formatMonthShortRu(prevFirstDay));
                return (
                  <span
                    key={idx}
                    className="mr-[6px] w-[20px] shrink-0 text-[10.5px] whitespace-nowrap text-[var(--text-tertiary)] sm:w-[22px]"
                  >
                    {showMonth ? formatMonthShortRu(firstDay) : ''}
                  </span>
                );
              })}
            </div>

            <div className="flex gap-1.5">
              <div className="grid w-5 grid-rows-7 gap-[6px] pr-1 text-[10.5px] text-[var(--text-tertiary)]">
                {WEEKDAY_AXIS.map((label, idx) => (
                  <span key={idx} className="flex h-[20px] items-center leading-none sm:h-[22px]">
                    {label}
                  </span>
                ))}
              </div>

              <div className="flex gap-[6px]">
                {heatmap.map((col, colIdx) => (
                  <div key={colIdx} className="grid grid-rows-7 gap-[6px]">
                    {col.map((cell) => {
                      const isFuture = cell.isoDate > todayIso;
                      return (
                        <motion.button
                          key={cell.isoDate}
                          type="button"
                          disabled={isFuture}
                          whileHover={!isFuture ? { scale: 1.18 } : undefined}
                          whileTap={!isFuture ? { scale: 0.94 } : undefined}
                          onMouseEnter={() => setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          onFocus={() => setHoveredCell(cell)}
                          onBlur={() => setHoveredCell(null)}
                          aria-label={
                            isFuture
                              ? `${formatShortDayRu(cell.isoDate)}: будущий день`
                              : cell.frozen
                                ? `${formatShortDayRu(cell.isoDate)}: замороженный день`
                                : `${formatShortDayRu(cell.isoDate)}: выполнено ${cell.completedCount} из ${cell.scheduledCount}`
                          }
                          className={`h-[20px] w-[20px] rounded-[5px] sm:h-[22px] sm:w-[22px] ${
                            isFuture ? 'cursor-default' : ''
                          }`}
                          style={{
                            backgroundColor: getHeatColor(cell.level, isFuture, isDark, cell.frozen),
                            border: isFuture ? '1px dashed var(--border-hairline)' : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-[11.5px] text-[var(--text-tertiary)]">
          <span className="flex items-center gap-1">
            <Snowflake size={12} weight="fill" className="text-[var(--frost)]" aria-hidden="true" />
            Заморозка
          </span>
          <div className="flex items-center gap-1.5">
            <span>Меньше</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className="h-3 w-3 rounded-[3px]"
                style={{ backgroundColor: getHeatColor(lvl, false, isDark) }}
                aria-hidden="true"
              />
            ))}
            <span>Больше</span>
          </div>
        </div>
      </section>

      {/* 14-day momentum + per-habit consistency */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-card rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              Динамика за 14 дней
            </h2>
            <span className="tabular-nums text-[12.5px] text-[var(--text-secondary)]">
              {hoveredBarIdx !== null
                ? `${momentum[hoveredBarIdx].label}: ${momentum[hoveredBarIdx].percentage}%`
                : 'Процент выполнения'}
            </span>
          </div>

          <div className="mt-5 flex h-[176px] items-end justify-between gap-1.5">
            {momentum.map((pt, idx) => {
              const heightPct = pt.scheduledCount === 0 ? 4 : Math.max(6, pt.percentage);
              const isHighlighted = hoveredBarIdx === idx;
              const isFull = pt.percentage >= 100 && pt.scheduledCount > 0;
              return (
                <button
                  key={pt.isoDate}
                  type="button"
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                  onFocus={() => setHoveredBarIdx(idx)}
                  onBlur={() => setHoveredBarIdx(null)}
                  aria-label={`${pt.label}: ${pt.percentage}% (${pt.completedCount} из ${pt.scheduledCount})`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <motion.div
                      initial={{ scaleY: 0.08, opacity: 0.4 }}
                      animate={{
                        scaleY: 1,
                        opacity: hoveredBarIdx === null || isHighlighted ? 1 : 0.42,
                      }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.025,
                        ease: EASE_OUT_CALM,
                      }}
                      className="w-full max-w-[20px] rounded-t-md"
                      style={{
                        height: `${heightPct}%`,
                        transformOrigin: 'bottom',
                        backgroundColor: pt.frozen
                          ? 'var(--frost)'
                          : isFull
                            ? 'var(--success)'
                            : pt.percentage === 0
                              ? 'var(--ring-track)'
                              : 'var(--accent)',
                      }}
                    />
                  </div>
                  <span className="tabular-nums h-4 text-[10px] leading-4 text-[var(--text-tertiary)]">
                    {idx % 2 === 1 || idx === momentum.length - 1 ? pt.label.split(' ')[0] : '\u00A0'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="surface-card rounded-[26px] p-5 sm:p-6">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Регулярность по привычкам
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
            Доля закрытых дней за последние 30 дней
          </p>

          {habitStats.length === 0 ? (
            <p className="mt-6 text-[14px] text-[var(--text-secondary)]">
              Добавьте активные привычки, чтобы увидеть статистику.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {habitStats.map(({ habit, rate30, streak }, idx) => {
                const Icon = HABIT_ICON_COMPONENTS[habit.icon];
                const color = HABIT_COLORS[habit.color];
                const accentInk = isDark ? color.darkInk : color.ink;
                const softBg = isDark ? color.darkSoftBg : color.softBg;
                return (
                  <motion.button
                    key={habit.id}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onOpenDetail(habit.id)}
                    className="hover-surface -mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: softBg, color: accentInk }}
                      aria-hidden="true"
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                          {habit.name}
                        </span>
                        <span className="tabular-nums shrink-0 text-[12.5px] font-semibold text-[var(--text-primary)]">
                          {rate30}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: rate30 / 100 }}
                          transition={{
                            duration: 0.55,
                            delay: idx * 0.04,
                            ease: EASE_OUT_CALM,
                          }}
                          className="h-full w-full rounded-full"
                          style={{
                            transformOrigin: 'left',
                            backgroundColor: color.swatch,
                          }}
                        />
                      </div>
                      <span className="mt-1 block text-[11px] text-[var(--text-tertiary)]">
                        Серия: {formatStreakRu(streak)}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Milestones */}
      <section className="surface-card rounded-[26px] p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
            Достижения
          </h2>
          <span className="tabular-nums text-[12.5px] text-[var(--text-secondary)]">
            {milestones.filter((m) => m.unlocked).length} из {milestones.length}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {milestones.map((m) => {
            const Icon = MILESTONE_ICONS[m.icon];
            return (
              <div
                key={m.id}
                className={`flex flex-col rounded-2xl border p-4 ${
                  m.unlocked
                    ? 'border-[var(--accent)]/25 bg-[var(--accent-soft)]/45'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      m.unlocked
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon size={18} weight={m.unlocked ? 'fill' : 'regular'} />
                  </span>
                  <span className="tabular-nums text-[12px] font-medium text-[var(--text-secondary)]">
                    {m.targetLabel}
                  </span>
                </div>
                <h3 className="mt-3 text-[14.5px] font-semibold text-[var(--text-primary)]">
                  {m.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                  {m.description}
                </p>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: m.progress }}
                    transition={{ duration: 0.55, ease: EASE_OUT_CALM }}
                    className="h-full w-full rounded-full"
                    style={{
                      transformOrigin: 'left',
                      backgroundColor: m.unlocked ? 'var(--success)' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
