import type {
  CompletionMap,
  DailyMomentumPoint,
  DaySummary,
  FocusMinutesMap,
  FreezeMap,
  Habit,
  HeatmapCell,
  Milestone,
  MoodInsights,
  MoodMap,
  RhythmRank,
  WeeklyReview,
} from '../types/habit';
import {
  addDays,
  formatShortDayRu,
  getLastNDays,
  getWeekDaysMondayStart,
  getWeekdayIndex,
} from './dates';

export const WEEKLY_FREEZE_LIMIT = 1;

export function isScheduledOnDate(habit: Habit, isoDate: string): boolean {
  if (habit.scheduleDays.length === 0) return false;
  return habit.scheduleDays.includes(getWeekdayIndex(isoDate));
}

export function isDayFrozen(freezes: FreezeMap | undefined, isoDate: string): boolean {
  return Boolean(freezes && freezes[isoDate]);
}

export function getUsedFreezesInWeek(freezes: FreezeMap | undefined, isoDate: string): number {
  if (!freezes) return 0;
  const week = getWeekDaysMondayStart(isoDate);
  return week.reduce((acc, day) => acc + (freezes[day] ? 1 : 0), 0);
}

export function getRemainingFreezesThisWeek(freezes: FreezeMap | undefined, isoDate: string): number {
  return Math.max(0, WEEKLY_FREEZE_LIMIT - getUsedFreezesInWeek(freezes, isoDate));
}

export function getHabitValue(completions: CompletionMap, habitId: string, isoDate: string): number {
  const value = completions[habitId]?.[isoDate];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return value;
}

export function getHabitTarget(habit: Habit): number {
  if (habit.kind === 'boolean' || habit.kind === 'quit') return 1;
  return Math.max(1, Math.round(habit.target));
}

export function isHabitCompletedOnDate(
  habit: Habit,
  completions: CompletionMap,
  isoDate: string
): boolean {
  return getHabitValue(completions, habit.id, isoDate) >= getHabitTarget(habit);
}

export function getHabitProgressRatio(
  habit: Habit,
  completions: CompletionMap,
  isoDate: string
): number {
  const value = getHabitValue(completions, habit.id, isoDate);
  const target = getHabitTarget(habit);
  return Math.max(0, Math.min(1, value / target));
}

export function getActiveHabits(habits: Habit[]): Habit[] {
  return habits.filter((h) => !h.archived);
}

export function getDaySummary(
  habits: Habit[],
  completions: CompletionMap,
  isoDate: string
): DaySummary {
  const active = getActiveHabits(habits);
  const scheduled = active.filter((h) => isScheduledOnDate(h, isoDate));

  if (scheduled.length === 0) {
    return {
      isoDate,
      scheduledCount: 0,
      completedCount: 0,
      progressRatio: 0,
      percentage: 0,
    };
  }

  let completedCount = 0;
  let ratioSum = 0;

  for (const habit of scheduled) {
    const ratio = getHabitProgressRatio(habit, completions, isoDate);
    ratioSum += ratio;
    if (ratio >= 1) completedCount += 1;
  }

  const progressRatio = ratioSum / scheduled.length;
  return {
    isoDate,
    scheduledCount: scheduled.length,
    completedCount,
    progressRatio,
    percentage: Math.round(progressRatio * 100),
  };
}

/**
 * Current streak in scheduled days ending at `referenceIso`.
 * Non-scheduled rest days and frozen days are skipped without breaking the streak.
 * If `referenceIso` itself is scheduled but not yet completed, the streak checks
 * from the prior scheduled day so active streaks do not falsely drop to 0 mid-day.
 */
export function getCurrentStreak(
  habit: Habit,
  completions: CompletionMap,
  referenceIso: string,
  maxLookbackDays = 365,
  freezes?: FreezeMap
): number {
  if (habit.scheduleDays.length === 0) return 0;

  let cursor = referenceIso;
  let streak = 0;
  let graceSkipped = false;

  for (let i = 0; i < maxLookbackDays; i += 1) {
    if (!isScheduledOnDate(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }

    if (isHabitCompletedOnDate(habit, completions, cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }

    // Frozen day preserves the streak without incrementing completed count.
    if (isDayFrozen(freezes, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }

    // Grace period: if today (referenceIso) is not done yet, keep counting from previous scheduled day.
    if (i === 0 && !graceSkipped) {
      graceSkipped = true;
      cursor = addDays(cursor, -1);
      continue;
    }

    break;
  }

  return streak;
}

export function getLongestStreak(
  habit: Habit,
  completions: CompletionMap,
  referenceIso: string,
  freezes?: FreezeMap
): number {
  if (habit.scheduleDays.length === 0) return 0;

  const habitDates = Object.keys(completions[habit.id] ?? {})
    .filter((d) => d <= referenceIso && isHabitCompletedOnDate(habit, completions, d))
    .sort();

  if (habitDates.length === 0) return 0;

  const startIso = habitDates[0];
  let cursor = startIso;
  let best = 0;
  let current = 0;
  let guard = 0;

  while (cursor <= referenceIso && guard < 2000) {
    if (isScheduledOnDate(habit, cursor)) {
      if (isHabitCompletedOnDate(habit, completions, cursor)) {
        current += 1;
        if (current > best) best = current;
      } else if (!isDayFrozen(freezes, cursor)) {
        current = 0;
      }
    }
    cursor = addDays(cursor, 1);
    guard += 1;
  }

  return best;
}

export function getCompletionRate(
  habit: Habit,
  completions: CompletionMap,
  referenceIso: string,
  windowDays: number
): number {
  if (windowDays <= 0 || habit.scheduleDays.length === 0) return 0;

  const days = getLastNDays(referenceIso, windowDays);
  let scheduled = 0;
  let completed = 0;

  for (const iso of days) {
    if (!isScheduledOnDate(habit, iso)) continue;
    scheduled += 1;
    if (isHabitCompletedOnDate(habit, completions, iso)) {
      completed += 1;
    }
  }

  if (scheduled === 0) return 0;
  return Math.round((completed / scheduled) * 100);
}

export function getTotalCompletedDays(habit: Habit, completions: CompletionMap): number {
  const entries = completions[habit.id];
  if (!entries) return 0;
  const target = getHabitTarget(habit);
  let count = 0;
  for (const value of Object.values(entries)) {
    if (typeof value === 'number' && value >= target) count += 1;
  }
  return count;
}

export function getTotalCheckinsAllHabits(habits: Habit[], completions: CompletionMap): number {
  let total = 0;
  for (const habit of habits) {
    total += getTotalCompletedDays(habit, completions);
  }
  return total;
}

export function getAverageRate(
  habits: Habit[],
  completions: CompletionMap,
  referenceIso: string,
  windowDays: number
): number {
  const days = getLastNDays(referenceIso, windowDays);
  let scheduled = 0;
  let completed = 0;

  const active = getActiveHabits(habits);
  for (const iso of days) {
    for (const habit of active) {
      if (!isScheduledOnDate(habit, iso)) continue;
      scheduled += 1;
      if (isHabitCompletedOnDate(habit, completions, iso)) {
        completed += 1;
      }
    }
  }

  if (scheduled === 0) return 0;
  return Math.round((completed / scheduled) * 100);
}

export function getBestActiveStreak(
  habits: Habit[],
  completions: CompletionMap,
  referenceIso: string,
  freezes?: FreezeMap
): number {
  const active = getActiveHabits(habits);
  if (active.length === 0) return 0;
  return Math.max(...active.map((h) => getCurrentStreak(h, completions, referenceIso, 365, freezes)));
}

export function getMoodInsights(
  habits: Habit[],
  completions: CompletionMap,
  moods: MoodMap | undefined,
  referenceIso: string,
  windowDays = 30
): MoodInsights {
  if (!moods) {
    return {
      recordedDays: 0,
      highMoodDays: 0,
      lowMoodDays: 0,
      highMoodRate: null,
      lowMoodRate: null,
    };
  }

  const active = getActiveHabits(habits);
  const days = getLastNDays(referenceIso, windowDays);

  let recordedDays = 0;
  let highMoodDays = 0;
  let lowMoodDays = 0;
  let highSum = 0;
  let lowSum = 0;

  for (const iso of days) {
    const mood = moods[iso];
    if (!mood) continue;
    const summary = getDaySummary(active, completions, iso);
    if (summary.scheduledCount === 0) continue;

    recordedDays += 1;
    if (mood >= 4) {
      highMoodDays += 1;
      highSum += summary.percentage;
    } else {
      lowMoodDays += 1;
      lowSum += summary.percentage;
    }
  }

  return {
    recordedDays,
    highMoodDays,
    lowMoodDays,
    highMoodRate: highMoodDays > 0 ? Math.round(highSum / highMoodDays) : null,
    lowMoodRate: lowMoodDays > 0 ? Math.round(lowSum / lowMoodDays) : null,
  };
}

function ratioToLevel(ratio: number, scheduledCount: number): 0 | 1 | 2 | 3 | 4 {
  if (scheduledCount === 0 || ratio <= 0) return 0;
  if (ratio < 0.34) return 1;
  if (ratio < 0.67) return 2;
  if (ratio < 1) return 3;
  return 4;
}

/**
 * Generates an aligned Monday..Sunday matrix of `weeks` columns ending in the
 * week containing `endIso`. Future days after `endIso` remain level 0.
 */
export function getHeatmapData(
  habits: Habit[],
  completions: CompletionMap,
  endIso: string,
  weeks = 16,
  freezes?: FreezeMap
): HeatmapCell[][] {
  const currentWeek = getWeekDaysMondayStart(endIso);
  const firstMonday = addDays(currentWeek[0], -(weeks - 1) * 7);
  const active = getActiveHabits(habits);
  const columns: HeatmapCell[][] = [];

  for (let w = 0; w < weeks; w += 1) {
    const column: HeatmapCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const isoDate = addDays(firstMonday, w * 7 + d);
      if (isoDate > endIso) {
        column.push({
          isoDate,
          level: 0,
          completedCount: 0,
          scheduledCount: 0,
          ratio: 0,
          frozen: false,
        });
        continue;
      }
      const summary = getDaySummary(active, completions, isoDate);
      column.push({
        isoDate,
        level: ratioToLevel(summary.progressRatio, summary.scheduledCount),
        completedCount: summary.completedCount,
        scheduledCount: summary.scheduledCount,
        ratio: summary.progressRatio,
        frozen: isDayFrozen(freezes, isoDate),
      });
    }
    columns.push(column);
  }

  return columns;
}

export function getHabitHeatmapData(
  habit: Habit,
  completions: CompletionMap,
  endIso: string,
  weeks = 12,
  freezes?: FreezeMap
): HeatmapCell[][] {
  return getHeatmapData([habit], completions, endIso, weeks, freezes);
}

export function getDailyMomentum(
  habits: Habit[],
  completions: CompletionMap,
  endIso: string,
  days = 14,
  freezes?: FreezeMap
): DailyMomentumPoint[] {
  const active = getActiveHabits(habits);
  return getLastNDays(endIso, days).map((isoDate) => {
    const summary = getDaySummary(active, completions, isoDate);
    return {
      isoDate,
      label: formatShortDayRu(isoDate),
      percentage: summary.percentage,
      completedCount: summary.completedCount,
      scheduledCount: summary.scheduledCount,
      frozen: isDayFrozen(freezes, isoDate),
    };
  });
}

export function getMilestones(
  habits: Habit[],
  completions: CompletionMap,
  referenceIso: string,
  freezes?: FreezeMap
): Milestone[] {
  const active = getActiveHabits(habits);
  const totalCompleted = getTotalCheckinsAllHabits(habits, completions);
  const longestAny = active.reduce(
    (max, h) => Math.max(max, getLongestStreak(h, completions, referenceIso, freezes)),
    0
  );
  const perfectDays = getLastNDays(referenceIso, 60).filter((iso) => {
    const s = getDaySummary(active, completions, iso);
    return s.scheduledCount > 0 && s.completedCount === s.scheduledCount;
  }).length;
  const weekAvg = getAverageRate(active, completions, referenceIso, 7);

  return [
    {
      id: 'first-step',
      title: 'Первый шаг',
      description: 'Отметьте любую привычку выполненной',
      targetLabel: `${Math.min(totalCompleted, 1)} / 1`,
      unlocked: totalCompleted >= 1,
      progress: Math.min(1, totalCompleted / 1),
      icon: 'Target',
    },
    {
      id: 'streak-7',
      title: 'Неделя в ритме',
      description: 'Удержите серию из 7 запланированных дней',
      targetLabel: `${Math.min(longestAny, 7)} / 7 дн.`,
      unlocked: longestAny >= 7,
      progress: Math.min(1, longestAny / 7),
      icon: 'Fire',
    },
    {
      id: 'perfect-5',
      title: 'Пять идеальных дней',
      description: 'Закройте 100% привычек в течение 5 дней',
      targetLabel: `${Math.min(perfectDays, 5)} / 5 дн.`,
      unlocked: perfectDays >= 5,
      progress: Math.min(1, perfectDays / 5),
      icon: 'CalendarCheck',
    },
    {
      id: 'streak-21',
      title: 'Устойчивый ритм',
      description: 'Серия из 21 дня по одной привычке',
      targetLabel: `${Math.min(longestAny, 21)} / 21 дн.`,
      unlocked: longestAny >= 21,
      progress: Math.min(1, longestAny / 21),
      icon: 'Trophy',
    },
    {
      id: 'checkins-50',
      title: 'Полсотни отметок',
      description: 'Соберите 50 выполненных привычек всего',
      targetLabel: `${Math.min(totalCompleted, 50)} / 50`,
      unlocked: totalCompleted >= 50,
      progress: Math.min(1, totalCompleted / 50),
      icon: 'Medal',
    },
    {
      id: 'week-85',
      title: 'Точная неделя',
      description: 'Средняя регулярность за 7 дней не ниже 85%',
      targetLabel: `${weekAvg}% / 85%`,
      unlocked: weekAvg >= 85 && active.length > 0,
      progress: Math.min(1, weekAvg / 85),
      icon: 'Lightning',
    },
  ];
}

const RANK_TIERS: { level: number; title: string; minXp: number }[] = [
  { level: 1, title: 'Искра', minXp: 0 },
  { level: 2, title: 'Импульс', minXp: 150 },
  { level: 3, title: 'Ритм', minXp: 400 },
  { level: 4, title: 'Поток', minXp: 850 },
  { level: 5, title: 'Мастер', minXp: 1500 },
  { level: 6, title: 'Абсолют', minXp: 2600 },
];

export function getRhythmRank(
  habits: Habit[],
  completions: CompletionMap,
  focusMinutesByDate: FocusMinutesMap | undefined,
  referenceIso: string
): RhythmRank {
  const active = getActiveHabits(habits);
  const completedCheckins = getTotalCheckinsAllHabits(habits, completions);
  const perfectDays = getLastNDays(referenceIso, 90).filter((iso) => {
    const s = getDaySummary(active, completions, iso);
    return s.scheduledCount > 0 && s.completedCount === s.scheduledCount;
  }).length;
  const focusMinutesTotal = Object.values(focusMinutesByDate ?? {}).reduce(
    (sum, min) => sum + (typeof min === 'number' && Number.isFinite(min) && min > 0 ? Math.round(min) : 0),
    0
  );

  const xp = completedCheckins * 15 + perfectDays * 10 + focusMinutesTotal;

  let currentTier = RANK_TIERS[0];
  let nextTier: (typeof RANK_TIERS)[number] | null = null;

  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (xp >= RANK_TIERS[i].minXp) {
      currentTier = RANK_TIERS[i];
      nextTier = RANK_TIERS[i + 1] ?? null;
    } else {
      break;
    }
  }

  const progress = nextTier
    ? Math.max(0, Math.min(1, (xp - currentTier.minXp) / (nextTier.minXp - currentTier.minXp)))
    : 1;

  return {
    level: currentTier.level,
    title: currentTier.title,
    xp,
    currentLevelXp: currentTier.minXp,
    nextLevelXp: nextTier ? nextTier.minXp : null,
    progress,
    remainingXp: nextTier ? Math.max(0, nextTier.minXp - xp) : 0,
    completedCheckins,
    perfectDays,
    focusMinutesTotal,
  };
}

export function getWeeklyReview(
  habits: Habit[],
  completions: CompletionMap,
  focusMinutesByDate: FocusMinutesMap | undefined,
  referenceIso: string
): WeeklyReview {
  const active = getActiveHabits(habits);
  const currentDays = getLastNDays(referenceIso, 7);
  const prevDays = getLastNDays(addDays(referenceIso, -7), 7);

  let scheduledCount = 0;
  let completedCount = 0;
  let focusMinutes = 0;

  for (const iso of currentDays) {
    focusMinutes += focusMinutesByDate?.[iso] ?? 0;
    for (const habit of active) {
      if (!isScheduledOnDate(habit, iso)) continue;
      scheduledCount += 1;
      if (isHabitCompletedOnDate(habit, completions, iso)) {
        completedCount += 1;
      }
    }
  }

  let prevScheduled = 0;
  let prevCompleted = 0;
  for (const iso of prevDays) {
    for (const habit of active) {
      if (!isScheduledOnDate(habit, iso)) continue;
      prevScheduled += 1;
      if (isHabitCompletedOnDate(habit, completions, iso)) {
        prevCompleted += 1;
      }
    }
  }

  const currentRate = scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
  const previousRate = prevScheduled > 0 ? Math.round((prevCompleted / prevScheduled) * 100) : null;
  const deltaRate = previousRate !== null ? currentRate - previousRate : null;

  let topHabit: WeeklyReview['topHabit'] = null;
  for (const habit of active) {
    let hSched = 0;
    let hDone = 0;
    for (const iso of currentDays) {
      if (!isScheduledOnDate(habit, iso)) continue;
      hSched += 1;
      if (isHabitCompletedOnDate(habit, completions, iso)) hDone += 1;
    }
    if (hDone === 0) continue;
    const rate = hSched > 0 ? Math.round((hDone / hSched) * 100) : 0;
    if (
      !topHabit ||
      hDone > topHabit.completedCount ||
      (hDone === topHabit.completedCount && rate > topHabit.rate)
    ) {
      topHabit = {
        id: habit.id,
        name: habit.name,
        completedCount: hDone,
        rate,
        color: habit.color,
        icon: habit.icon,
        kind: habit.kind,
      };
    }
  }

  return {
    currentRate,
    previousRate,
    deltaRate,
    completedCount,
    scheduledCount,
    focusMinutes: Math.round(focusMinutes),
    topHabit,
  };
}
