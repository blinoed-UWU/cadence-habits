import { describe, expect, it } from 'vitest';
import type { CompletionMap, FreezeMap, Habit, MoodMap } from '../../types/habit';
import {
  addDays,
  formatISODate,
  formatScheduleLabelRu,
  getWeekDaysMondayStart,
  isValidISODate,
} from '../dates';
import {
  getCompletionRate,
  getCurrentStreak,
  getDaySummary,
  getHabitProgressRatio,
  getHeatmapData,
  getLongestStreak,
  getMoodInsights,
  getRemainingFreezesThisWeek,
  getRhythmRank,
  getWeeklyReview,
  isHabitCompletedOnDate,
} from '../analytics';
import { createEmptyState, validateImportedState } from '../storage';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Тест',
    description: '',
    kind: 'boolean',
    target: 1,
    unit: '',
    color: 'blue',
    icon: 'Drop',
    timeOfDay: 'morning',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
    createdAt: '2026-01-01',
    archived: false,
    ...overrides,
  };
}

describe('dates helpers', () => {
  it('formats local dates without UTC drift', () => {
    const d = new Date(2026, 11, 24, 23, 55, 0);
    expect(formatISODate(d)).toBe('2026-12-24');
  });

  it('validates ISO dates strictly', () => {
    expect(isValidISODate('2026-12-24')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('24-12-2026')).toBe(false);
  });

  it('computes Monday-start weeks correctly including Sundays', () => {
    const week = getWeekDaysMondayStart('2026-12-27');
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-12-21');
    expect(week[6]).toBe('2026-12-27');
  });

  it('formats readable Russian schedule labels', () => {
    expect(formatScheduleLabelRu([0, 1, 2, 3, 4, 5, 6])).toBe('Каждый день');
    expect(formatScheduleLabelRu([1, 2, 3, 4, 5])).toBe('По будням');
    expect(formatScheduleLabelRu([0, 6])).toBe('По выходным');
    expect(formatScheduleLabelRu([1, 3, 5])).toBe('Пн, Ср, Пт');
  });

  it('handles month and year boundaries in addDays', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('analytics', () => {
  it('computes boolean and counter progress ratios cleanly', () => {
    const counter = makeHabit({ id: 'water', kind: 'counter', target: 8, unit: 'стак.' });
    const completions: CompletionMap = {
      water: { '2026-12-24': 4, '2026-12-23': 12 },
    };
    expect(getHabitProgressRatio(counter, completions, '2026-12-24')).toBe(0.5);
    expect(isHabitCompletedOnDate(counter, completions, '2026-12-24')).toBe(false);
    expect(getHabitProgressRatio(counter, completions, '2026-12-23')).toBe(1);
    expect(isHabitCompletedOnDate(counter, completions, '2026-12-23')).toBe(true);
  });

  it('preserves weekday-only streak across weekends', () => {
    const weekdayHabit = makeHabit({ id: 'work', scheduleDays: [1, 2, 3, 4, 5] });
    const completions: CompletionMap = {
      work: { '2026-12-17': 1, '2026-12-18': 1, '2026-12-21': 1 },
    };
    expect(getCurrentStreak(weekdayHabit, completions, '2026-12-21')).toBe(3);
  });

  it('preserves current and longest streaks across frozen days', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = {
      daily: { '2026-12-20': 1, '2026-12-21': 1, '2026-12-23': 1, '2026-12-24': 1 },
    };
    const freezes: FreezeMap = { '2026-12-22': true };
    expect(getCurrentStreak(daily, completions, '2026-12-24', 365, freezes)).toBe(4);
    expect(getLongestStreak(daily, completions, '2026-12-24', freezes)).toBe(4);
    expect(getCurrentStreak(daily, completions, '2026-12-24')).toBe(2);
    expect(getRemainingFreezesThisWeek(freezes, '2026-12-24')).toBe(0);
    expect(getRemainingFreezesThisWeek(freezes, '2026-12-14')).toBe(1);
  });

  it('grants grace day when today is scheduled and not completed yet', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = {
      daily: { '2026-12-21': 1, '2026-12-22': 1, '2026-12-23': 1 },
    };
    expect(getCurrentStreak(daily, completions, '2026-12-24')).toBe(3);
  });

  it('breaks streak when yesterday and today are both missed', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = { daily: { '2026-12-22': 1 } };
    expect(getCurrentStreak(daily, completions, '2026-12-24')).toBe(0);
  });

  it('calculates longest streak accurately', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = {
      daily: {
        '2026-12-01': 1,
        '2026-12-02': 1,
        '2026-12-03': 1,
        '2026-12-04': 1,
        '2026-12-06': 1,
        '2026-12-07': 1,
      },
    };
    expect(getLongestStreak(daily, completions, '2026-12-24')).toBe(4);
  });

  it('excludes archived habits from day summary', () => {
    const h1 = makeHabit({ id: 'h1', archived: false });
    const h2 = makeHabit({ id: 'h2', archived: true });
    const completions: CompletionMap = { h1: { '2026-12-24': 1 } };
    const summary = getDaySummary([h1, h2], completions, '2026-12-24');
    expect(summary.scheduledCount).toBe(1);
    expect(summary.completedCount).toBe(1);
    expect(summary.percentage).toBe(100);
  });

  it('computes completion rate over windowDays', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = {
      daily: { '2026-12-24': 1, '2026-12-23': 1, '2026-12-22': 1, '2026-12-21': 1 },
    };
    expect(getCompletionRate(daily, completions, '2026-12-24', 8)).toBe(50);
  });

  it('computes mood correlation insights', () => {
    const daily = makeHabit({ id: 'daily' });
    const completions: CompletionMap = { daily: { '2026-12-24': 1, '2026-12-23': 1 } };
    const moods: MoodMap = { '2026-12-24': 5, '2026-12-23': 4, '2026-12-22': 2 };
    const insights = getMoodInsights([daily], completions, moods, '2026-12-24', 10);
    expect(insights.recordedDays).toBe(3);
    expect(insights.highMoodRate).toBe(100);
    expect(insights.lowMoodRate).toBe(0);
  });

  it('builds aligned heatmap columns with 7 rows each', () => {
    const h = makeHabit({ id: 'h1' });
    const matrix = getHeatmapData([h], { h1: { '2026-12-24': 1 } }, '2026-12-24', 16);
    expect(matrix).toHaveLength(16);
    expect(matrix[0]).toHaveLength(7);
    expect(matrix[15][6].isoDate > '2026-12-24').toBe(true);
    expect(matrix[15][6].level).toBe(0);
  });

  it('handles quit habits as single clean-day target', () => {
    const quit = makeHabit({ id: 'nosugar', kind: 'quit', target: 5 });
    expect(getHabitProgressRatio(quit, { nosugar: { '2026-12-24': 1 } }, '2026-12-24')).toBe(1);
    expect(isHabitCompletedOnDate(quit, { nosugar: { '2026-12-24': 1 } }, '2026-12-24')).toBe(true);
    expect(isHabitCompletedOnDate(quit, {}, '2026-12-24')).toBe(false);
  });

  it('computes RhythmRank XP and tier transitions', () => {
    const h = makeHabit({ id: 'h1' });
    const completions: CompletionMap = {
      h1: {
        '2026-12-20': 1,
        '2026-12-21': 1,
        '2026-12-22': 1,
        '2026-12-23': 1,
        '2026-12-24': 1,
      },
    };
    // 5 checkins * 15 + 5 perfect days * 10 + 45 focus min = 75 + 50 + 45 = 170 XP -> level 2 (Импульс)
    const rank = getRhythmRank([h], completions, { '2026-12-24': 45 }, '2026-12-24');
    expect(rank.xp).toBe(170);
    expect(rank.level).toBe(2);
    expect(rank.title).toBe('Импульс');
    expect(rank.focusMinutesTotal).toBe(45);
    expect(rank.remainingXp).toBe(230);
  });

  it('computes WeeklyReview delta, focus minutes and top habit', () => {
    const h1 = makeHabit({ id: 'h1', name: 'Бег' });
    const h2 = makeHabit({ id: 'h2', name: 'Чтение' });
    const completions: CompletionMap = {
      h1: {
        '2026-12-16': 1,
        '2026-12-21': 1,
        '2026-12-22': 1,
        '2026-12-23': 1,
        '2026-12-24': 1,
      },
      h2: {
        '2026-12-24': 1,
      },
    };
    const review = getWeeklyReview([h1, h2], completions, { '2026-12-23': 25, '2026-12-24': 15 }, '2026-12-24');
    expect(review.completedCount).toBe(5);
    expect(review.scheduledCount).toBe(14);
    expect(review.currentRate).toBe(36);
    expect(review.previousRate).toBe(7);
    expect(review.deltaRate).toBe(29);
    expect(review.focusMinutes).toBe(40);
    expect(review.topHabit?.id).toBe('h1');
    expect(review.topHabit?.completedCount).toBe(4);
  });
});

describe('storage validation', () => {
  it('starts empty with onboarded=false and accepts v1/v2/v3/v4 backups with quit & focusMinutesByDate', () => {
    const empty = createEmptyState(false);
    expect(empty.version).toBe(4);
    expect(empty.onboarded).toBe(false);
    expect(empty.habits).toEqual([]);
    expect(empty.focusMinutesByDate).toEqual({});

    const h = makeHabit({ id: 'h1', name: 'Вода' });
    const q = makeHabit({ id: 'q1', name: 'Без сахара', kind: 'quit', target: 1 });
    const v1 = validateImportedState({
      version: 1,
      habits: [h, q],
      completions: { h1: { '2026-12-24': 1 } },
      notes: {},
    });
    expect(v1).not.toBeNull();
    expect(v1?.version).toBe(4);
    expect(v1?.onboarded).toBe(true);
    expect(v1?.moods).toEqual({});
    expect(v1?.freezes).toEqual({});
    expect(v1?.focusMinutesByDate).toEqual({});
    expect(v1?.habits[1].kind).toBe('quit');

    const v4 = validateImportedState({
      version: 4,
      habits: [h],
      completions: {},
      focusMinutesByDate: { '2026-12-24': 50, bad: 10, '2026-12-23': -5 },
    });
    expect(v4?.focusMinutesByDate).toEqual({ '2026-12-24': 50 });

    expect(validateImportedState(null)).toBeNull();
    expect(validateImportedState({ habits: 'bad' })).toBeNull();
  });
});
