import type {
  AppState,
  CompletionMap,
  FocusMinutesMap,
  FreezeMap,
  Habit,
  HabitColor,
  HabitIconName,
  MoodLevel,
  MoodMap,
  NotesMap,
  ThemeMode,
  TimeOfDay,
  WeekdayIndex,
} from '../types/habit';
import { isValidISODate } from './dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from './theme';

export const STORAGE_KEY = 'cadence.state.v3';
export const THEME_KEY = 'cadence.theme.v1';

const VALID_COLORS = new Set<HabitColor>(Object.keys(HABIT_COLORS) as HabitColor[]);
const VALID_ICONS = new Set<HabitIconName>(Object.keys(HABIT_ICON_COMPONENTS) as HabitIconName[]);
const VALID_TIMES = new Set<TimeOfDay>(['morning', 'afternoon', 'evening', 'anytime']);

export function createEmptyState(onboarded = false): AppState {
  return {
    version: 4,
    onboarded,
    habits: [],
    completions: {},
    notes: {},
    moods: {},
    freezes: {},
    focusMinutesByDate: {},
  };
}

function isValidHabit(value: unknown): value is Habit {
  if (!value || typeof value !== 'object') return false;
  const h = value as Record<string, unknown>;
  if (typeof h.id !== 'string' || !h.id.trim()) return false;
  if (typeof h.name !== 'string' || !h.name.trim()) return false;
  if (h.kind !== 'boolean' && h.kind !== 'counter' && h.kind !== 'quit') return false;
  if (typeof h.target !== 'number' || !Number.isFinite(h.target) || h.target < 1) return false;
  if (typeof h.color !== 'string' || !VALID_COLORS.has(h.color as HabitColor)) return false;
  if (typeof h.icon !== 'string' || !VALID_ICONS.has(h.icon as HabitIconName)) return false;
  if (typeof h.timeOfDay !== 'string' || !VALID_TIMES.has(h.timeOfDay as TimeOfDay)) return false;
  if (!Array.isArray(h.scheduleDays)) return false;
  const validDays = h.scheduleDays.every(
    (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
  );
  if (!validDays) return false;
  if (typeof h.createdAt !== 'string' || !isValidISODate(h.createdAt)) return false;
  return true;
}

export function validateImportedState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.habits)) return null;

  const habits: Habit[] = [];
  const seenIds = new Set<string>();

  for (const item of obj.habits) {
    if (!isValidHabit(item)) return null;
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    const scheduleDays = Array.from(new Set(item.scheduleDays)).sort((a, b) => a - b) as WeekdayIndex[];
    habits.push({
      id: item.id,
      name: item.name.trim().slice(0, 80),
      description: typeof item.description === 'string' ? item.description.trim().slice(0, 220) : '',
      kind: item.kind,
      target:
        item.kind === 'boolean' || item.kind === 'quit'
          ? 1
          : Math.min(999, Math.max(1, Math.round(item.target))),
      unit: typeof item.unit === 'string' ? item.unit.trim().slice(0, 24) : '',
      color: item.color,
      icon: item.icon,
      timeOfDay: item.timeOfDay,
      scheduleDays,
      createdAt: item.createdAt,
      archived: Boolean(item.archived),
    });
  }

  const completions: CompletionMap = {};
  if (obj.completions && typeof obj.completions === 'object') {
    for (const [habitId, dates] of Object.entries(obj.completions as Record<string, unknown>)) {
      if (!seenIds.has(habitId) || !dates || typeof dates !== 'object') continue;
      const sanitizedDates: Record<string, number> = {};
      for (const [iso, val] of Object.entries(dates as Record<string, unknown>)) {
        if (isValidISODate(iso) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
          sanitizedDates[iso] = Math.round(val);
        }
      }
      completions[habitId] = sanitizedDates;
    }
  }

  const notes: NotesMap = {};
  if (obj.notes && typeof obj.notes === 'object') {
    for (const [habitId, dates] of Object.entries(obj.notes as Record<string, unknown>)) {
      if (!seenIds.has(habitId) || !dates || typeof dates !== 'object') continue;
      const sanitizedNotes: Record<string, string> = {};
      for (const [iso, text] of Object.entries(dates as Record<string, unknown>)) {
        if (isValidISODate(iso) && typeof text === 'string' && text.trim()) {
          sanitizedNotes[iso] = text.slice(0, 500);
        }
      }
      notes[habitId] = sanitizedNotes;
    }
  }

  const moods: MoodMap = {};
  if (obj.moods && typeof obj.moods === 'object') {
    for (const [iso, level] of Object.entries(obj.moods as Record<string, unknown>)) {
      if (
        isValidISODate(iso) &&
        typeof level === 'number' &&
        Number.isInteger(level) &&
        level >= 1 &&
        level <= 5
      ) {
        moods[iso] = level as MoodLevel;
      }
    }
  }

  const freezes: FreezeMap = {};
  if (obj.freezes && typeof obj.freezes === 'object') {
    for (const [iso, enabled] of Object.entries(obj.freezes as Record<string, unknown>)) {
      if (isValidISODate(iso) && enabled === true) {
        freezes[iso] = true;
      }
    }
  }

  const focusMinutesByDate: FocusMinutesMap = {};
  if (obj.focusMinutesByDate && typeof obj.focusMinutesByDate === 'object') {
    for (const [iso, val] of Object.entries(obj.focusMinutesByDate as Record<string, unknown>)) {
      if (isValidISODate(iso) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        focusMinutesByDate[iso] = Math.min(1440, Math.round(val));
      }
    }
  }

  return {
    version: 4,
    onboarded: Boolean(obj.onboarded) || habits.length > 0,
    habits,
    completions,
    notes,
    moods,
    freezes,
    focusMinutesByDate,
  };
}

/** Starts clean at Day 0 with NO fake habits and NO fake history. */
export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createEmptyState(false);
    }
    const parsed: unknown = JSON.parse(raw);
    const validated = validateImportedState(parsed);
    if (validated) return validated;
  } catch {
    // Ignore corrupt storage and start cleanly.
  }
  return createEmptyState(false);
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully.
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch {
    // Ignore storage errors.
  }
  return 'dark';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
}

export function exportStateToJSON(state: AppState): string {
  return JSON.stringify(state, null, 2);
}
