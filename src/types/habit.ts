export type HabitKind = 'boolean' | 'counter';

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

export type ViewTab = 'today' | 'insights' | 'manage';

/** Weekday index matching Date.getDay(): 0 = Sun, 1 = Mon, ... 6 = Sat */
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Habit {
  id: string;
  name: string;
  description: string;
  kind: HabitKind;
  target: number; // 1 for boolean; >= 1 for counter
  unit: string; // e.g. 'стакан', 'мин', 'стр.'
  color: HabitColor;
  icon: HabitIconName;
  timeOfDay: TimeOfDay;
  scheduleDays: WeekdayIndex[]; // sorted unique 0..6
  createdAt: string; // local ISO YYYY-MM-DD
  archived: boolean;
}

/** habitId -> isoDate (YYYY-MM-DD) -> numeric value (boolean uses 1) */
export type CompletionMap = Record<string, Record<string, number>>;

/** habitId -> isoDate (YYYY-MM-DD) -> note text */
export type NotesMap = Record<string, Record<string, string>>;

export interface AppState {
  version: 1;
  habits: Habit[];
  completions: CompletionMap;
  notes: NotesMap;
}

export interface DaySummary {
  isoDate: string;
  scheduledCount: number;
  completedCount: number;
  progressRatio: number; // average progress across scheduled habits (0..1)
  percentage: number; // 0..100 integer
}

export interface HeatmapCell {
  isoDate: string;
  level: 0 | 1 | 2 | 3 | 4;
  completedCount: number;
  scheduledCount: number;
  ratio: number;
}

export interface DailyMomentumPoint {
  isoDate: string;
  label: string;
  percentage: number;
  completedCount: number;
  scheduledCount: number;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  targetLabel: string;
  unlocked: boolean;
  progress: number; // 0..1
  icon: 'Fire' | 'CalendarCheck' | 'Trophy' | 'Target' | 'Medal' | 'Lightning';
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
