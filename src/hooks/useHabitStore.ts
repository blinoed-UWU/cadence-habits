import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Habit, HabitDraft, HabitPack, MoodLevel, ThemeMode } from '../types/habit';
import { getTodayISO } from '../lib/dates';
import {
  createEmptyState,
  loadState,
  loadThemeMode,
  saveState,
  saveThemeMode,
  validateImportedState,
} from '../lib/storage';
import { getDaySummary, getHabitTarget, getRemainingFreezesThisWeek } from '../lib/analytics';
import {
  loadSoundEnabled,
  playCelebration,
  playComplete,
  playTap,
  saveSoundEnabled,
} from '../lib/sound';

export interface ToastMessage {
  id: number;
  text: string;
  undoAction?: () => void;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `habit-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function applyThemeClass(mode: ThemeMode): boolean {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#10100F' : '#F5F2EB');
  }
  return isDark;
}

function draftToHabit(draft: HabitDraft, todayIso: string): Habit {
  return {
    id: generateId(),
    name: draft.name.trim(),
    description: draft.description.trim(),
    kind: draft.kind,
    target: draft.kind === 'counter' ? Math.max(1, Math.round(draft.target)) : 1,
    unit: draft.kind === 'counter' ? draft.unit.trim() : '',
    color: draft.color,
    icon: draft.icon,
    timeOfDay: draft.timeOfDay,
    scheduleDays: Array.from(new Set(draft.scheduleDays)).sort((a, b) => a - b),
    createdAt: todayIso,
    archived: false,
  };
}

export function useHabitStore() {
  const todayIso = useMemo(() => getTodayISO(), []);
  const [state, setState] = useState<AppState>(() => loadState());
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [isDark, setIsDark] = useState<boolean>(() => applyThemeClass(loadThemeMode()));
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveThemeMode(themeMode);
    setIsDark(applyThemeClass(themeMode));

    if (themeMode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setIsDark(applyThemeClass('system'));
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, [themeMode]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((text: string, undoAction?: () => void) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToast({ id, text, undoAction });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast((current) => (current?.id === id ? null : current));
      },
      undoAction ? 4800 : 2400
    );
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = useCallback(() => {
    playTap(soundEnabled);
    setThemeMode((prev) => {
      const currentlyDark =
        prev === 'dark' ||
        (prev === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      return currentlyDark ? 'light' : 'dark';
    });
  }, [soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playComplete(true);
      return next;
    });
  }, []);

  const completeOnboarding = useCallback(
    (selectedDrafts: HabitDraft[]) => {
      const created = selectedDrafts.map((d) => draftToHabit(d, todayIso));
      const completions: AppState['completions'] = {};
      for (const h of created) {
        completions[h.id] = {};
      }
      setState({
        version: 4,
        onboarded: true,
        habits: created,
        completions,
        notes: {},
        moods: {},
        freezes: {},
        focusMinutesByDate: {},
      });
      setSelectedDate(todayIso);
      if (created.length > 0) {
        playCelebration(soundEnabled);
      } else {
        playTap(soundEnabled);
      }
    },
    [todayIso, soundEnabled]
  );

  const toggleHabit = useCallback(
    (habitId: string, isoDate: string) => {
      setState((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const target = getHabitTarget(habit);
        const currentValue = prev.completions[habitId]?.[isoDate] ?? 0;
        const nextValue = currentValue >= target ? 0 : target;
        const habitCompletions = { ...(prev.completions[habitId] ?? {}) };
        if (nextValue === 0) {
          delete habitCompletions[isoDate];
        } else {
          habitCompletions[isoDate] = nextValue;
        }
        const nextCompletions = {
          ...prev.completions,
          [habitId]: habitCompletions,
        };

        if (nextValue > 0) {
          const prevSummary = getDaySummary(prev.habits, prev.completions, isoDate);
          const nextSummary = getDaySummary(prev.habits, nextCompletions, isoDate);
          if (nextSummary.percentage >= 100 && prevSummary.percentage < 100) {
            playCelebration(soundEnabled);
            showToast(habit.kind === 'quit' ? 'Чистый день засчитан! Все цели закрыты' : 'Все привычки на день закрыты');
          } else {
            playComplete(soundEnabled);
            if (habit.kind === 'quit') {
              showToast('Чистый день засчитан!');
            }
          }
        } else {
          playTap(soundEnabled);
        }

        return { ...prev, completions: nextCompletions };
      });
    },
    [soundEnabled, showToast]
  );

  const stepHabitValue = useCallback(
    (habitId: string, isoDate: string, delta: number) => {
      setState((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const target = getHabitTarget(habit);
        const currentValue = prev.completions[habitId]?.[isoDate] ?? 0;
        const nextValue = Math.max(0, Math.min(999, currentValue + delta));
        const habitCompletions = { ...(prev.completions[habitId] ?? {}) };
        if (nextValue === 0) {
          delete habitCompletions[isoDate];
        } else {
          habitCompletions[isoDate] = nextValue;
        }

        if (currentValue < target && nextValue >= target) {
          playComplete(soundEnabled);
        } else {
          playTap(soundEnabled);
        }

        return {
          ...prev,
          completions: {
            ...prev.completions,
            [habitId]: habitCompletions,
          },
        };
      });
    },
    [soundEnabled]
  );

  const setMood = useCallback(
    (isoDate: string, level: MoodLevel | null) => {
      playTap(soundEnabled);
      setState((prev) => {
        const nextMoods = { ...prev.moods };
        if (level === null || prev.moods[isoDate] === level) {
          delete nextMoods[isoDate];
        } else {
          nextMoods[isoDate] = level;
        }
        return { ...prev, moods: nextMoods };
      });
    },
    [soundEnabled]
  );

  const toggleFreeze = useCallback(
    (isoDate: string) => {
      const alreadyFrozen = Boolean(state.freezes[isoDate]);
      if (!alreadyFrozen && getRemainingFreezesThisWeek(state.freezes, isoDate) <= 0) {
        showToast('Заморозка на этой неделе уже использована');
        playTap(soundEnabled);
        return;
      }

      playComplete(soundEnabled);
      setState((prev) => {
        const nextFreezes = { ...prev.freezes };
        if (nextFreezes[isoDate]) {
          delete nextFreezes[isoDate];
        } else {
          nextFreezes[isoDate] = true;
        }
        return { ...prev, freezes: nextFreezes };
      });
      showToast(alreadyFrozen ? 'Заморозка снята' : 'День заморожен — серии защищены');
    },
    [state.freezes, soundEnabled, showToast]
  );

  const logFocusSession = useCallback(
    (habitId: string | null, minutes: number) => {
      const safeMinutes = Math.max(1, Math.round(minutes));
      setState((prev) => {
        const nextFocusMinutes = {
          ...(prev.focusMinutesByDate ?? {}),
          [todayIso]: (prev.focusMinutesByDate?.[todayIso] ?? 0) + safeMinutes,
        };

        if (!habitId) {
          playCelebration(soundEnabled);
          showToast(`Фокус (${safeMinutes} мин) завершён`);
          return { ...prev, focusMinutesByDate: nextFocusMinutes };
        }

        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) {
          playCelebration(soundEnabled);
          showToast(`Фокус (${safeMinutes} мин) завершён`);
          return { ...prev, focusMinutesByDate: nextFocusMinutes };
        }

        const target = getHabitTarget(habit);
        const currentValue = prev.completions[habitId]?.[todayIso] ?? 0;
        let nextValue = currentValue;
        if (habit.kind === 'boolean' || habit.kind === 'quit') {
          nextValue = 1;
        } else if (habit.unit.toLowerCase().includes('мин')) {
          nextValue = Math.min(999, currentValue + safeMinutes);
        } else {
          nextValue = Math.min(999, Math.max(target, currentValue + 1));
        }

        const habitCompletions = { ...(prev.completions[habitId] ?? {}) };
        habitCompletions[todayIso] = nextValue;
        playCelebration(soundEnabled);
        showToast(`+${safeMinutes} мин в «${habit.name}»`);

        return {
          ...prev,
          completions: { ...prev.completions, [habitId]: habitCompletions },
          focusMinutesByDate: nextFocusMinutes,
        };
      });
    },
    [todayIso, soundEnabled, showToast]
  );

  const createHabit = useCallback(
    (draft: HabitDraft) => {
      const newHabit = draftToHabit(draft, todayIso);
      setState((prev) => ({
        ...prev,
        onboarded: true,
        habits: [...prev.habits, newHabit],
        completions: { ...prev.completions, [newHabit.id]: {} },
      }));
      playComplete(soundEnabled);
      showToast(`Добавлена «${newHabit.name}»`);
      return newHabit;
    },
    [todayIso, soundEnabled, showToast]
  );

  const addHabitPack = useCallback(
    (pack: HabitPack) => {
      const existingNames = new Set(state.habits.map((h) => h.name.trim().toLowerCase()));
      const toAdd = pack.habits.filter((d) => !existingNames.has(d.name.trim().toLowerCase()));
      if (toAdd.length === 0) {
        showToast(`Набор «${pack.title}» уже добавлен`);
        return 0;
      }

      const created = toAdd.map((d) => draftToHabit(d, todayIso));
      setState((prev) => {
        const nextCompletions = { ...prev.completions };
        for (const h of created) nextCompletions[h.id] = {};
        return {
          ...prev,
          onboarded: true,
          habits: [...prev.habits, ...created],
          completions: nextCompletions,
        };
      });
      playCelebration(soundEnabled);
      showToast(`Добавлено из «${pack.title}»: ${created.length}`);
      return created.length;
    },
    [state.habits, todayIso, soundEnabled, showToast]
  );

  const updateHabit = useCallback(
    (habitId: string, draft: HabitDraft) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                name: draft.name.trim(),
                description: draft.description.trim(),
                kind: draft.kind,
                target: draft.kind === 'counter' ? Math.max(1, Math.round(draft.target)) : 1,
                unit: draft.kind === 'counter' ? draft.unit.trim() : '',
                color: draft.color,
                icon: draft.icon,
                timeOfDay: draft.timeOfDay,
                scheduleDays: Array.from(new Set(draft.scheduleDays)).sort((a, b) => a - b),
              }
            : h
        ),
      }));
      playComplete(soundEnabled);
      showToast('Сохранено');
    },
    [soundEnabled, showToast]
  );

  const archiveHabit = useCallback(
    (habitId: string, archived: boolean) => {
      const target = state.habits.find((h) => h.id === habitId);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived } : h)),
      }));
      playTap(soundEnabled);
      if (target) {
        showToast(archived ? `«${target.name}» в архиве` : `«${target.name}» восстановлена`, () => {
          setState((prev) => ({
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === habitId ? { ...h, archived: !archived } : h
            ),
          }));
        });
      }
    },
    [state.habits, soundEnabled, showToast]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const index = state.habits.findIndex((h) => h.id === habitId);
      if (index === -1) return;
      const removed = state.habits[index];
      const removedCompletions = state.completions[habitId] ?? {};
      const removedNotes = state.notes[habitId] ?? {};

      setState((prev) => {
        const nextCompletions = { ...prev.completions };
        const nextNotes = { ...prev.notes };
        delete nextCompletions[habitId];
        delete nextNotes[habitId];
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
          completions: nextCompletions,
          notes: nextNotes,
        };
      });
      playTap(soundEnabled);
      showToast(`«${removed.name}» удалена`, () => {
        setState((prev) => {
          if (prev.habits.some((h) => h.id === removed.id)) return prev;
          const nextHabits = [...prev.habits];
          nextHabits.splice(Math.min(index, nextHabits.length), 0, removed);
          return {
            ...prev,
            habits: nextHabits,
            completions: { ...prev.completions, [removed.id]: removedCompletions },
            notes: { ...prev.notes, [removed.id]: removedNotes },
          };
        });
      });
    },
    [state.habits, state.completions, state.notes, soundEnabled, showToast]
  );

  const reorderHabit = useCallback(
    (habitId: string, direction: 'up' | 'down') => {
      playTap(soundEnabled);
      setState((prev) => {
        const activeIds = prev.habits.filter((h) => !h.archived).map((h) => h.id);
        const pos = activeIds.indexOf(habitId);
        if (pos === -1) return prev;
        const swapPos = direction === 'up' ? pos - 1 : pos + 1;
        if (swapPos < 0 || swapPos >= activeIds.length) return prev;

        const swapId = activeIds[swapPos];
        const a = prev.habits.findIndex((h) => h.id === habitId);
        const b = prev.habits.findIndex((h) => h.id === swapId);
        if (a === -1 || b === -1) return prev;

        const nextHabits = [...prev.habits];
        [nextHabits[a], nextHabits[b]] = [nextHabits[b], nextHabits[a]];
        return { ...prev, habits: nextHabits };
      });
    },
    [soundEnabled]
  );

  const setHabitNote = useCallback((habitId: string, isoDate: string, text: string) => {
    setState((prev) => {
      const habitNotes = { ...(prev.notes[habitId] ?? {}) };
      if (!text.trim()) {
        delete habitNotes[isoDate];
      } else {
        habitNotes[isoDate] = text.slice(0, 500);
      }
      return { ...prev, notes: { ...prev.notes, [habitId]: habitNotes } };
    });
  }, []);

  const importState = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      try {
        const parsed: unknown = JSON.parse(rawJson);
        const validated = validateImportedState(parsed);
        if (!validated) {
          return { ok: false, message: 'Файл не похож на резервную копию Cadence.' };
        }
        setState(validated);
        playComplete(soundEnabled);
        showToast(`Импортировано привычек: ${validated.habits.length}`);
        return { ok: true, message: `Загружено привычек: ${validated.habits.length}.` };
      } catch {
        return { ok: false, message: 'Не удалось прочитать JSON-файл.' };
      }
    },
    [soundEnabled, showToast]
  );

  const resetAllData = useCallback(() => {
    const previous = state;
    setState(createEmptyState(false));
    setSelectedDate(todayIso);
    playTap(soundEnabled);
    showToast('Данные сброшены', () => setState(previous));
  }, [state, todayIso, soundEnabled, showToast]);

  return {
    todayIso,
    state,
    selectedDate,
    setSelectedDate,
    themeMode,
    isDark,
    toggleTheme,
    soundEnabled,
    toggleSound,
    toast,
    dismissToast,
    completeOnboarding,
    toggleHabit,
    stepHabitValue,
    setMood,
    toggleFreeze,
    logFocusSession,
    createHabit,
    addHabitPack,
    updateHabit,
    archiveHabit,
    deleteHabit,
    reorderHabit,
    setHabitNote,
    importState,
    resetAllData,
  };
}
