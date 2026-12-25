import { useState } from 'react';
import {
  CalendarCheck,
  Fire,
  Lightning,
  Medal,
  Smiley,
  SmileyBlank,
  SmileyMeh,
  SmileySad,
  SmileyWink,
  Target,
  Trophy,
} from '@phosphor-icons/react';
import type {
  CompletionMap,
  FocusMinutesMap,
  FreezeMap,
  Habit,
  HeatmapCell,
  MoodLevel,
  MoodMap,
} from '../types/habit';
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
  getRhythmRank,
  getTotalCheckinsAllHabits,
  getWeeklyReview,
} from '../lib/analytics';
import { formatMonthShortRu, formatShortDayRu, formatStreakRu } from '../lib/dates';
import { HABIT_COLORS } from '../lib/theme';

interface InsightsViewProps {
  habits: Habit[];
  completions: CompletionMap;
  moods: MoodMap;
  freezes: FreezeMap;
  focusMinutesByDate: FocusMinutesMap;
  selectedDate: string;
  todayIso: string;
  isDark: boolean;
  onSetMood: (level: MoodLevel | null) => void;
  onOpenDetail: (habitId: string) => void;
}

const WEEKDAY_AXIS = ['Пн', '', 'Ср', '', 'Пт', '', 'Вс'];
const MILESTONE_ICONS = { Fire, CalendarCheck, Trophy, Target, Medal, Lightning };

const MOOD_OPTIONS: { level: MoodLevel; label: string; Icon: typeof Smiley }[] = [
  { level: 1, label: 'Тяжело', Icon: SmileySad },
  { level: 2, label: 'Устало', Icon: SmileyBlank },
  { level: 3, label: 'Ровно', Icon: SmileyMeh },
  { level: 4, label: 'Хорошо', Icon: Smiley },
  { level: 5, label: 'Отлично', Icon: SmileyWink },
];

function getHeatColor(
  level: HeatmapCell['level'],
  isFuture: boolean,
  isDark: boolean,
  frozen?: boolean
): string {
  if (isFuture) return 'transparent';
  if (frozen) return isDark ? 'rgba(107, 163, 190, 0.65)' : 'rgba(59, 115, 144, 0.6)';
  if (level === 0) return 'var(--ring-track)';
  if (isDark) {
    if (level === 1) return 'rgba(94, 168, 122, 0.24)';
    if (level === 2) return 'rgba(94, 168, 122, 0.45)';
    if (level === 3) return 'rgba(94, 168, 122, 0.72)';
    return '#D49A4A';
  }
  if (level === 1) return 'rgba(47, 122, 77, 0.18)';
  if (level === 2) return 'rgba(47, 122, 77, 0.38)';
  if (level === 3) return 'rgba(47, 122, 77, 0.65)';
  return '#9E6822';
}

export function InsightsView({
  habits,
  completions,
  moods,
  freezes,
  focusMinutesByDate,
  selectedDate,
  todayIso,
  isDark,
  onSetMood,
  onOpenDetail,
}: InsightsViewProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const active = getActiveHabits(habits);
  const avg7 = getAverageRate(habits, completions, todayIso, 7);
  const avg30 = getAverageRate(habits, completions, todayIso, 30);
  const bestStreak = getBestActiveStreak(habits, completions, todayIso, freezes);
  const totalCheckins = getTotalCheckinsAllHabits(habits, completions);
  const rank = getRhythmRank(habits, completions, focusMinutesByDate, todayIso);
  const weekly = getWeeklyReview(habits, completions, focusMinutesByDate, todayIso);
  const heatmap = getHeatmapData(habits, completions, todayIso, 16, freezes);
  const momentum = getDailyMomentum(habits, completions, todayIso, 14, freezes);
  const moodInsights = getMoodInsights(habits, completions, moods, todayIso, 30);
  const milestones = getMilestones(habits, completions, todayIso, freezes);
  const currentMood = moods[selectedDate] ?? null;

  const habitStats = active
    .map((habit) => ({
      habit,
      rate30: getCompletionRate(habit, completions, todayIso, 30),
      streak: getCurrentStreak(habit, completions, todayIso, 365, freezes),
    }))
    .sort((a, b) => b.rate30 - a.rate30);

  return (
    <div className="view-enter space-y-5">
      <div>
        <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em] md:text-[32px]">
          Прогресс
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Статистика строится исключительно по вашим реальным отметкам
        </p>
      </div>

      {/* Unified Ruled 4-Column KPI Strip */}
      <div className="card grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-[12px] sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: 'За 7 дней', value: `${avg7}%` },
          { label: 'За 30 дней', value: `${avg30}%` },
          { label: 'Лучшая серия', value: `${bestStreak} дн.` },
          { label: 'Всего отметок', value: String(totalCheckins) },
        ].map((kpi) => (
          <div key={kpi.label} className="px-4 py-4">
            <p className="text-[12px] text-[var(--text-tertiary)]">{kpi.label}</p>
            <p className="font-mono mt-1.5 text-[22px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Asymmetric Main Band: Wide Heatmap + Narrow Rank/Weekly Column */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="card rounded-[12px] p-5">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="text-[15px] font-medium">Активность за 16 недель</h2>
            <span className="font-mono text-[11.5px] text-[var(--text-tertiary)]">
              {hoveredCell && hoveredCell.isoDate <= todayIso
                ? `${formatShortDayRu(hoveredCell.isoDate)}: ${
                    hoveredCell.frozen
                      ? 'заморозка'
                      : `${hoveredCell.completedCount}/${hoveredCell.scheduledCount}`
                  }`
                : 'Наведите на клетку'}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto pb-1">
            <div className="inline-flex flex-col gap-1">
              <div className="flex pl-6">
                {heatmap.map((col, idx) => {
                  const firstDay = col[0].isoDate;
                  const prev = idx > 0 ? heatmap[idx - 1][0].isoDate : null;
                  const show = !prev || formatMonthShortRu(firstDay) !== formatMonthShortRu(prev);
                  return (
                    <span
                      key={idx}
                      className="font-mono mr-1.5 w-[16px] shrink-0 text-[9.5px] whitespace-nowrap text-[var(--text-tertiary)]"
                    >
                      {show ? formatMonthShortRu(firstDay) : ''}
                    </span>
                  );
                })}
              </div>
              <div className="flex gap-1.5">
                <div className="grid w-5 grid-rows-7 gap-1.5 text-[10px] text-[var(--text-tertiary)]">
                  {WEEKDAY_AXIS.map((lbl, idx) => (
                    <span key={idx} className="flex h-[16px] items-center">
                      {lbl}
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {heatmap.map((col, ci) => (
                    <div key={ci} className="grid grid-rows-7 gap-1.5">
                      {col.map((cell) => {
                        const future = cell.isoDate > todayIso;
                        return (
                          <button
                            key={cell.isoDate}
                            type="button"
                            disabled={future}
                            onMouseEnter={() => setHoveredCell(cell)}
                            onMouseLeave={() => setHoveredCell(null)}
                            onFocus={() => setHoveredCell(cell)}
                            aria-label={formatShortDayRu(cell.isoDate)}
                            className="h-[16px] w-[16px] rounded-[4px]"
                            style={{
                              backgroundColor: getHeatColor(cell.level, future, isDark, cell.frozen),
                              border: future ? '1px dashed var(--border)' : 'none',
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11.5px] text-[var(--text-tertiary)]">
            <span>Меньше</span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className="h-3 w-3 rounded-[3px]"
                  style={{ backgroundColor: getHeatColor(lvl as HeatmapCell['level'], false, isDark) }}
                />
              ))}
              <span className="ml-2">100% — латунь</span>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="card rounded-[12px] p-5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[12px] text-[var(--text-tertiary)]">Уровень ритма</p>
                <h2 className="mt-0.5 text-[20px] font-medium tracking-[-0.015em]">
                  Ур. {rank.level} {rank.title}
                </h2>
              </div>
              <span className="font-mono text-[13px] text-[var(--accent)]">{rank.xp} XP</span>
            </div>

            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
              <div
                className="h-full origin-left rounded-[2px] bg-[var(--accent)] transition-[transform] duration-300 ease-out"
                style={{ transform: `scaleX(${rank.progress})` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[12px] text-[var(--text-tertiary)]">
              <span className="font-mono">
                {rank.nextLevelXp !== null ? `Осталось ${rank.remainingXp} XP` : 'Максимум'}
              </span>
              <span className="font-mono">Фокус {rank.focusMinutesTotal}м</span>
            </div>
          </section>

          <section className="card flex-1 rounded-[12px] p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[15px] font-medium">Итоги недели</h2>
              <span className="font-mono text-[12px] text-[var(--text-tertiary)]">
                {weekly.completedCount}/{weekly.scheduledCount}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-mono text-[28px] font-medium leading-none">
                {weekly.currentRate}%
              </span>
              {weekly.deltaRate !== null && (
                <span
                  className={`font-mono text-[12px] ${
                    weekly.deltaRate > 0
                      ? 'text-[var(--success)]'
                      : weekly.deltaRate < 0
                        ? 'text-[var(--danger)]'
                        : 'text-[var(--text-tertiary)]'
                  }`}
                >
                  {weekly.deltaRate > 0 ? `+${weekly.deltaRate}%` : `${weekly.deltaRate}%`} к прошлой неделе
                </span>
              )}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-3 text-[13px] text-[var(--text-secondary)]">
              <div className="flex justify-between gap-2">
                <span>Фокус за 7 дней</span>
                <span className="font-mono text-[12px] text-[var(--text-primary)]">
                  {weekly.focusMinutes} мин
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Лучшая привычка</span>
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {weekly.topHabit
                    ? `${weekly.topHabit.name} (${weekly.topHabit.completedCount})`
                    : 'пока нет'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Daily Mood Strip */}
      <section className="card flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-5 py-4">
        <div>
          <h2 className="text-[14.5px] font-medium">Самочувствие сегодня</h2>
          <p className="text-[12.5px] text-[var(--text-tertiary)]">
            {moodInsights.recordedDays > 0 && moodInsights.highMoodRate !== null
              ? `В хорошие дни вы закрываете ${moodInsights.highMoodRate}% привычек`
              : 'Отмечайте состояние, чтобы видеть связь с регулярностью'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {MOOD_OPTIONS.map(({ level, label, Icon }) => {
            const selected = currentMood === level;
            return (
              <button
                key={level}
                type="button"
                aria-label={label}
                aria-pressed={selected}
                title={label}
                onClick={() => onSetMood(selected ? null : level)}
                className={`pressable flex h-9 w-9 items-center justify-center rounded-[8px] border ${
                  selected
                    ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-transparent bg-[var(--bg-canvas)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={19} weight={selected ? 'fill' : 'regular'} />
              </button>
            );
          })}
        </div>
      </section>

      {/* 14-day Momentum Bars */}
      <section className="card rounded-[12px] p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-medium">Последние 14 дней</h2>
          <span className="font-mono text-[11.5px] text-[var(--text-tertiary)]">0–100%</span>
        </div>
        <div className="mt-5 flex h-[136px] items-end justify-between gap-1.5">
          {momentum.map((pt, idx) => {
            const h = pt.scheduledCount === 0 ? 4 : Math.max(6, pt.percentage);
            return (
              <div key={pt.isoDate} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className="w-full max-w-[20px] rounded-t-[4px]"
                    style={{
                      height: `${h}%`,
                      backgroundColor: pt.frozen
                        ? 'var(--frost)'
                        : pt.percentage >= 100 && pt.scheduledCount > 0
                          ? 'var(--accent)'
                          : pt.percentage === 0
                            ? 'var(--ring-track)'
                            : 'var(--success-fill)',
                    }}
                    title={`${pt.label}: ${pt.percentage}%`}
                  />
                </div>
                <span className="font-mono h-3.5 text-[9.5px] leading-none text-[var(--text-tertiary)]">
                  {idx % 2 === 1 || idx === momentum.length - 1 ? pt.label.split(' ')[0] : '\u00A0'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-habit Ruled Consistency List */}
      {habitStats.length > 0 && (
        <section className="card overflow-hidden rounded-[12px]">
          <div className="border-b border-[var(--border)] px-5 py-3.5">
            <h2 className="text-[15px] font-medium">По привычкам за 30 дней</h2>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {habitStats.map(({ habit, rate30, streak }) => {
              const color = HABIT_COLORS[habit.color];
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => onOpenDetail(habit.id)}
                  className="pressable flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[var(--bg-hover)]"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: color.swatch }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-medium">{habit.name}</span>
                      <span className="font-mono text-[12px] text-[var(--text-primary)]">
                        {rate30}%
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1 flex-1 overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                        <div
                          className="h-full origin-left rounded-[2px]"
                          style={{
                            transform: `scaleX(${Math.max(0, Math.min(1, rate30 / 100))})`,
                            backgroundColor: color.swatch,
                          }}
                        />
                      </div>
                      <span className="font-mono shrink-0 text-[11px] text-[var(--text-tertiary)]">
                        {formatStreakRu(streak)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Milestones */}
      <section className="card rounded-[12px] p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-medium">Достижения</h2>
          <span className="font-mono text-[12px] text-[var(--text-tertiary)]">
            {milestones.filter((m) => m.unlocked).length}/{milestones.length}
          </span>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {milestones.map((m) => {
            const Icon = MILESTONE_ICONS[m.icon];
            return (
              <div
                key={m.id}
                className={`flex items-start gap-3 rounded-[10px] border p-3.5 ${
                  m.unlocked
                    ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--bg-canvas)] opacity-75'
                }`}
              >
                <Icon
                  size={17}
                  weight={m.unlocked ? 'fill' : 'regular'}
                  className={`mt-0.5 shrink-0 ${m.unlocked ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13.5px] font-medium">{m.title}</span>
                    <span className="font-mono shrink-0 text-[11px] text-[var(--text-tertiary)]">
                      {m.targetLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{m.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
