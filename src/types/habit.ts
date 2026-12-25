export type HabitKind = 'boolean' | 'counter' | 'quit';

export type HabitColor = 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'teal';

export type HabitIconName =
  | 'SneakerMove'
  | 'BookOpen'
  | 'Drop'
  | 'SunHorizon'
  | 'Brain'
  | 'Barbell'
  | 'Translate'
  | 'Code'
  | 'MoonStars'
  | 'Leaf'
  | 'MusicNotes'
  | 'Heart'
  | 'PencilSimple'
  | 'Coffee'
  | 'Bicycle'
  | 'Sparkle';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ViewTab = 'today' | 'focus' | 'insights' | 'manage';

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

/** Weekday index matching Date.getDay(): 0 = Sun, 1 = Mon, ... 6 = Sat */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Habit {
  id: string;
  name: string;
  description: string;
  kind: HabitKind;
  target: number;
  unit: string;
  color: HabitColor;
  icon: HabitIconName;
  timeOfDay: TimeOfDay;
  scheduleDays: WeekdayIndex[];
  createdAt: string;
  archived: boolean;
}

export type CompletionMap = Record<string, Record<string, number>>;
export type NotesMap = Record<string, Record<string, string>>;
export type MoodMap = Record<string, MoodLevel>;
export type FreezeMap = Record<string, boolean>;
export type FocusMinutesMap = Record<string, number>;

export interface AppState {
  version: 1 | 2 | 3 | 4;
  onboarded: boolean;
  habits: Habit[];
  completions: CompletionMap;
  notes: NotesMap;
  moods: MoodMap;
  freezes: FreezeMap;
  focusMinutesByDate: FocusMinutesMap;
}

export interface DaySummary {
  isoDate: string;
  scheduledCount: number;
  completedCount: number;
  progressRatio: number;
  percentage: number;
}

export interface HeatmapCell {
  isoDate: string;
  level: 0 | 1 | 2 | 3 | 4;
  completedCount: number;
  scheduledCount: number;
  ratio: number;
  frozen?: boolean;
}

export interface DailyMomentumPoint {
  isoDate: string;
  label: string;
  percentage: number;
  completedCount: number;
  scheduledCount: number;
  frozen?: boolean;
}

export interface MoodInsights {
  recordedDays: number;
  highMoodDays: number;
  lowMoodDays: number;
  highMoodRate: number | null;
  lowMoodRate: number | null;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  targetLabel: string;
  unlocked: boolean;
  progress: number;
  icon: 'Fire' | 'CalendarCheck' | 'Trophy' | 'Target' | 'Medal' | 'Lightning';
}

export interface RhythmRank {
  level: number;
  title: string;
  xp: number;
  currentLevelXp: number;
  nextLevelXp: number | null;
  progress: number;
  remainingXp: number;
  completedCheckins: number;
  perfectDays: number;
  focusMinutesTotal: number;
}

export interface WeeklyReview {
  currentRate: number;
  previousRate: number | null;
  deltaRate: number | null;
  completedCount: number;
  scheduledCount: number;
  focusMinutes: number;
  topHabit: {
    id: string;
    name: string;
    completedCount: number;
    rate: number;
    color: HabitColor;
    icon: HabitIconName;
    kind: HabitKind;
  } | null;
}

export interface HabitDraft {
  name: string;
  description: string;
  kind: HabitKind;
  target: number;
  unit: string;
  color: HabitColor;
  icon: HabitIconName;
  timeOfDay: TimeOfDay;
  scheduleDays: WeekdayIndex[];
}

export interface HabitPack {
  id: string;
  title: string;
  subtitle: string;
  accent: HabitColor;
  icon: HabitIconName;
  habits: HabitDraft[];
}
