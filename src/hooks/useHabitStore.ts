import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Habit, HabitDraft, ThemeMode } from '../types/habit';
import { getTodayISO } from '../lib/dates';
import {
  createEmptyState,
  createSeedState,
  loadState,
  loadThemeMode,
  saveState,
  saveThemeMode,
  validateImportedState,
} from '../lib/storage';
import { getHabitTarget } from '../lib/analytics';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'success' | 'danger';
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
  }
  return isDark;
}

export function useHabitStore() {
  const todayIso = useMemo(() => getTodayISO(), []);
  const [state, setState] = useState<AppState>(() => loadState(todayIso));
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [isDark, setIsDark] = useState<boolean>(() => applyThemeClass(loadThemeMode()));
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

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (text: string, options?: { tone?: 'default' | 'success' | 'danger'; undoAction?: () => void }) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setToast({
        id,
        text,
        tone: options?.tone ?? 'default',
        undoAction: options?.undoAction,
      });
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast((current) => (current?.id === id ? null : current));
        },
        options?.undoAction ? 5200 : 2800
      );
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const currentlyDark =
        prev === 'dark' ||
        (prev === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      return currentlyDark ? 'light' : 'dark';
    });
  }, []);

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
        return {
          ...prev,
          completions: {
            ...prev.completions,
            [habitId]: habitCompletions,
          },
        };
      });
    },
    []
  );

  const stepHabitValue = useCallback((habitId: string, isoDate: string, delta: number) => {
    setState((prev) => {
      const habit = prev.habits.find((h) => h.id === habitId);
      if (!habit) return prev;
      const currentValue = prev.completions[habitId]?.[isoDate] ?? 0;
      const nextValue = Math.max(0, Math.min(999, currentValue + delta));
      const habitCompletions = { ...(prev.completions[habitId] ?? {}) };
      if (nextValue === 0) {
        delete habitCompletions[isoDate];
      } else {
        habitCompletions[isoDate] = nextValue;
      }
      return {
        ...prev,
        completions: {
          ...prev.completions,
          [habitId]: habitCompletions,
        },
      };
    });
  }, []);

  const createHabit = useCallback(
    (draft: HabitDraft) => {
      const newHabit: Habit = {
        id: generateId(),
        name: draft.name.trim(),
        description: draft.description.trim(),
        kind: draft.kind,
        target: draft.kind === 'boolean' ? 1 : Math.max(1, Math.round(draft.target)),
        unit: draft.kind === 'boolean' ? '' : draft.unit.trim(),
        color: draft.color,
        icon: draft.icon,
        timeOfDay: draft.timeOfDay,
        scheduleDays: Array.from(new Set(draft.scheduleDays)).sort((a, b) => a - b),
        createdAt: todayIso,
        archived: false,
      };
      setState((prev) => ({
        ...prev,
        habits: [...prev.habits, newHabit],
        completions: {
          ...prev.completions,
          [newHabit.id]: {},
        },
      }));
      showToast(`Привычка «${newHabit.name}» создана`, { tone: 'success' });
      return newHabit;
    },
    [todayIso, showToast]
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
                target: draft.kind === 'boolean' ? 1 : Math.max(1, Math.round(draft.target)),
                unit: draft.kind === 'boolean' ? '' : draft.unit.trim(),
                color: draft.color,
                icon: draft.icon,
                timeOfDay: draft.timeOfDay,
                scheduleDays: Array.from(new Set(draft.scheduleDays)).sort((a, b) => a - b),
              }
            : h
        ),
      }));
      showToast('Изменения сохранены', { tone: 'success' });
    },
    [showToast]
  );

  const archiveHabit = useCallback(
    (habitId: string, archived: boolean) => {
      const targetHabit = state.habits.find((h) => h.id === habitId);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived } : h)),
      }));
      if (targetHabit) {
        showToast(
          archived ? `«${targetHabit.name}» в архиве` : `«${targetHabit.name}» восстановлена`,
          {
            undoAction: () => {
              setState((prev) => ({
                ...prev,
                habits: prev.habits.map((h) =>
                  h.id === habitId ? { ...h, archived: !archived } : h
                ),
              }));
            },
          }
        );
      }
    },
    [state.habits, showToast]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const index = state.habits.findIndex((h) => h.id === habitId);
      if (index === -1) return;
      const removedHabit = state.habits[index];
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

      showToast(`«${removedHabit.name}» удалена`, {
        tone: 'danger',
        undoAction: () => {
          setState((prev) => {
            if (prev.habits.some((h) => h.id === removedHabit.id)) return prev;
            const nextHabits = [...prev.habits];
            const insertAt = Math.min(index, nextHabits.length);
            nextHabits.splice(insertAt, 0, removedHabit);
            return {
              ...prev,
              habits: nextHabits,
              completions: {
                ...prev.completions,
                [removedHabit.id]: removedCompletions,
              },
              notes: {
                ...prev.notes,
                [removedHabit.id]: removedNotes,
              },
            };
          });
        },
      });
    },
    [state.habits, state.completions, state.notes, showToast]
  );

  const reorderHabit = useCallback((habitId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const activeIds = prev.habits.filter((h) => !h.archived).map((h) => h.id);
      const pos = activeIds.indexOf(habitId);
      if (pos === -1) return prev;
      const swapPos = direction === 'up' ? pos - 1 : pos + 1;
      if (swapPos < 0 || swapPos >= activeIds.length) return prev;

      const swapId = activeIds[swapPos];
      const fullIdxA = prev.habits.findIndex((h) => h.id === habitId);
      const fullIdxB = prev.habits.findIndex((h) => h.id === swapId);
      if (fullIdxA === -1 || fullIdxB === -1) return prev;

      const nextHabits = [...prev.habits];
      [nextHabits[fullIdxA], nextHabits[fullIdxB]] = [nextHabits[fullIdxB], nextHabits[fullIdxA]];
      return {
        ...prev,
        habits: nextHabits,
      };
    });
  }, []);

  const setHabitNote = useCallback((habitId: string, isoDate: string, text: string) => {
    setState((prev) => {
      const habitNotes = { ...(prev.notes[habitId] ?? {}) };
      if (!text.trim()) {
        delete habitNotes[isoDate];
      } else {
        habitNotes[isoDate] = text.slice(0, 500);
      }
      return {
        ...prev,
        notes: {
          ...prev.notes,
          [habitId]: habitNotes,
        },
      };
    });
  }, []);

  const importState = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      try {
        const parsed: unknown = JSON.parse(rawJson);
        const validated = validateImportedState(parsed);
        if (!validated) {
          return {
            ok: false,
            message: 'Файл не похож на экспорт Cadence. Выберите корректный JSON.',
          };
        }
        setState(validated);
        showToast(`Импортировано привычек: ${validated.habits.length}`, { tone: 'success' });
        return {
          ok: true,
          message: `Загружено привычек: ${validated.habits.length}.`,
        };
      } catch {
        return {
          ok: false,
          message: 'Не удалось прочитать JSON. Проверьте содержимое файла.',
        };
      }
    },
    [showToast]
  );

  const loadDemoData = useCallback(() => {
    const previous = state;
    const demo = createSeedState(todayIso);
    setState(demo);
    setSelectedDate(todayIso);
    showToast('Демо-данные загружены', {
      tone: 'success',
      undoAction: () => setState(previous),
    });
  }, [state, todayIso, showToast]);

  const resetAllData = useCallback(() => {
    const previous = state;
    setState(createEmptyState());
    setSelectedDate(todayIso);
    showToast('Все данные очищены', {
      undoAction: () => setState(previous),
    });
  }, [state, todayIso, showToast]);

  return {
    todayIso,
    state,
    selectedDate,
    setSelectedDate,
    themeMode,
    setThemeMode,
    isDark,
    toggleTheme,
    toast,
    dismissToast,
    toggleHabit,
    stepHabitValue,
    createHabit,
    updateHabit,
    archiveHabit,
    deleteHabit,
    reorderHabit,
    setHabitNote,
    importState,
    loadDemoData,
    resetAllData,
  };
}
