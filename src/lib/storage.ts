import type {
  AppState,
  CompletionMap,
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
import { addDays, getWeekdayIndex, isValidISODate } from './dates';
import { HABIT_COLORS, HABIT_ICON_COMPONENTS } from './theme';

export const STORAGE_KEY = 'cadence.state.v1';
export const THEME_KEY = 'cadence.theme.v1';

const VALID_COLORS = new Set<HabitColor>(Object.keys(HABIT_COLORS) as HabitColor[]);
const VALID_ICONS = new Set<HabitIconName>(Object.keys(HABIT_ICON_COMPONENTS) as HabitIconName[]);
const VALID_TIMES = new Set<TimeOfDay>(['morning', 'afternoon', 'evening', 'anytime']);

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

export function createSeedState(todayIso: string): AppState {
  const createdAt = addDays(todayIso, -42);

  const habits: Habit[] = [
    {
      id: 'habit-run',
      name: 'Утренняя пробежка',
      description: 'Лёгкий бег на 20–30 минут в комфортном пульсе',
      kind: 'boolean',
      target: 1,
      unit: '',
      color: 'emerald',
      icon: 'SneakerMove',
      timeOfDay: 'morning',
      scheduleDays: [1, 2, 3, 4, 5, 6],
      createdAt,
      archived: false,
    },
    {
      id: 'habit-water',
      name: 'Вода',
      description: 'Поддерживать водный баланс в течение дня',
      kind: 'counter',
      target: 8,
      unit: 'стак.',
      color: 'blue',
      icon: 'Drop',
      timeOfDay: 'anytime',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
      archived: false,
    },
    {
      id: 'habit-reading',
      name: 'Чтение',
      description: 'Нон-фикшн или художественная литература без телефона',
      kind: 'counter',
      target: 30,
      unit: 'мин',
      color: 'amber',
      icon: 'BookOpen',
      timeOfDay: 'evening',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
      archived: false,
    },
    {
      id: 'habit-mindful',
      name: 'Осознанность',
      description: '10 минут спокойного дыхания перед началом дел',
      kind: 'boolean',
      target: 1,
      unit: '',
      color: 'indigo',
      icon: 'Brain',
      timeOfDay: 'morning',
      scheduleDays: [0, 1, 2, 3, 4, 5, 6],
      createdAt,
      archived: false,
    },
    {
      id: 'habit-english',
      name: 'Английский',
      description: 'Короткая сессия чтения, подкаста или карточек слов',
      kind: 'boolean',
      target: 1,
      unit: '',
      color: 'teal',
      icon: 'Translate',
      timeOfDay: 'afternoon',
      scheduleDays: [1, 2, 3, 4, 5],
      createdAt,
      archived: false,
    },
  ];

  const completions: CompletionMap = {};
  for (const habit of habits) {
    completions[habit.id] = {};
  }

  const moods: MoodMap = {};

  // Deterministic 35-day history so rings, streaks, mood correlation, and heatmaps look natural on first load.
  for (let offset = 35; offset >= 1; offset -= 1) {
    const iso = addDays(todayIso, -offset);
    const weekday = getWeekdayIndex(iso);

    let dayDone = 0;
    let dayTotal = 0;

    for (const habit of habits) {
      if (!habit.scheduleDays.includes(weekday)) continue;
      dayTotal += 1;

      const r = hashSeed(`${habit.id}:${iso}`);
      const rate = offset <= 6 ? 0.92 : habit.id === 'habit-english' ? 0.72 : 0.8;

      if (habit.kind === 'boolean') {
        if (r < rate) {
          completions[habit.id][iso] = 1;
          dayDone += 1;
        }
      } else if (r < rate) {
        completions[habit.id][iso] = habit.target;
        dayDone += 1;
      } else if (r < rate + 0.14) {
        completions[habit.id][iso] = Math.max(1, Math.floor(habit.target * (0.4 + (r - rate) * 3)));
      }
    }

    // Correlate demo mood gently with completion rate for realistic insights.
    if (offset <= 21 && dayTotal > 0) {
      const ratio = dayDone / dayTotal;
      const jitter = hashSeed(`mood:${iso}`);
      if (ratio >= 0.85) {
        moods[iso] = jitter > 0.45 ? 5 : 4;
      } else if (ratio >= 0.6) {
        moods[iso] = jitter > 0.4 ? 4 : 3;
      } else {
        moods[iso] = jitter > 0.55 ? 3 : 2;
      }
    }
  }

  // Partially completed today so the Activity Ring immediately shows live progress.
  completions['habit-mindful'][todayIso] = 1;
  completions['habit-water'][todayIso] = 5;
  completions['habit-reading'][todayIso] = 15;
  moods[todayIso] = 4;

  // One historical freeze from 9 days ago so users see the shield indicator on the heatmap.
  const freezes: FreezeMap = {
    [addDays(todayIso, -9)]: true,
  };

  const notes: NotesMap = {
    'habit-run': {
      [addDays(todayIso, -1)]: 'Отличный темп утром, прохладно и тихо в парке.',
    },
    'habit-reading': {
      [addDays(todayIso, -2)]: 'Дочитал главу про дизайн повседневных вещей.',
    },
  };

  return {
    version: 2,
    habits,
    completions,
    notes,
    moods,
    freezes,
  };
}

export function createEmptyState(): AppState {
  return {
    version: 2,
    habits: [],
    completions: {},
    notes: {},
    moods: {},
    freezes: {},
  };
}

function isValidHabit(value: unknown): value is Habit {
  if (!value || typeof value !== 'object') return false;
  const h = value as Record<string, unknown>;
  if (typeof h.id !== 'string' || !h.id.trim()) return false;
  if (typeof h.name !== 'string' || !h.name.trim()) return false;
  if (h.kind !== 'boolean' && h.kind !== 'counter') return false;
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
      target: item.kind === 'boolean' ? 1 : Math.min(999, Math.max(1, Math.round(item.target))),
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

  return {
    version: 2,
    habits,
    completions,
    notes,
    moods,
    freezes,
  };
}

export function loadState(todayIso: string): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState(todayIso);
      saveState(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    const validated = validateImportedState(parsed);
    if (validated) return validated;
  } catch {
    // Fall back to fresh seed if storage is corrupted or unavailable.
  }
  return createSeedState(todayIso);
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully.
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
