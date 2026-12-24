import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Habit, HabitDraft, HabitPack, MoodLevel, ThemeMode } from '../types/habit';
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
  tone?: 'default' | 'success' | 'danger' | 'frost';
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

  const showToast = useCallback(
    (
      text: string,
      options?: { tone?: ToastMessage['tone']; undoAction?: () => void }
    ) => {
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
            showToast('Все привычки на день закрыты!', { tone: 'success' });
          } else {
            playComplete(soundEnabled);
          }
        } else {
          playTap(soundEnabled);
        }

        return {
          ...prev,
          completions: nextCompletions,
        };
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
        return {
          ...prev,
          moods: nextMoods,
        };
      });
    },
    [soundEnabled]
  );

  const toggleFreeze = useCallback(
    (isoDate: string) => {
      const alreadyFrozen = Boolean(state.freezes[isoDate]);
      if (!alreadyFrozen) {
        const remaining = getRemainingFreezesThisWeek(state.freezes, isoDate);
        if (remaining <= 0) {
          showToast('На этой неделе заморозка уже использована (1 в неделю)', { tone: 'frost' });
          playTap(soundEnabled);
          return;
        }
      }

      playComplete(soundEnabled);
      setState((prev) => {
        const nextFreezes = { ...prev.freezes };
        if (nextFreezes[isoDate]) {
          delete nextFreezes[isoDate];
        } else {
          nextFreezes[isoDate] = true;
        }
        return {
          ...prev,
          freezes: nextFreezes,
        };
      });
      showToast(
        alreadyFrozen
          ? 'Заморозка дня снята'
          : 'День заморожен — серии в безопасности',
        { tone: 'frost' }
      );
    },
    [state.freezes, soundEnabled, showToast]
  );

  const logFocusSession = useCallback(
    (habitId: string | null, minutes: number) => {
      if (!habitId) {
        playCelebration(soundEnabled);
        showToast(`Фокус-сессия (${minutes} мин) завершена`, { tone: 'success' });
        return;
      }

      setState((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const target = getHabitTarget(habit);
        const currentValue = prev.completions[habitId]?.[todayIso] ?? 0;
        let nextValue = currentValue;
        if (habit.kind === 'boolean') {
          nextValue = 1;
        } else if (habit.unit.toLowerCase().includes('мин')) {
          nextValue = Math.min(999, currentValue + minutes);
        } else {
          nextValue = Math.min(999, Math.max(target, currentValue + 1));
        }

        const habitCompletions = { ...(prev.completions[habitId] ?? {}) };
        habitCompletions[todayIso] = nextValue;

        playCelebration(soundEnabled);
        showToast(`+${minutes} мин засчитано в «${habit.name}»`, { tone: 'success' });

        return {
          ...prev,
          completions: {
            ...prev.completions,
            [habitId]: habitCompletions,
          },
        };
      });
    },
    [todayIso, soundEnabled, showToast]
  );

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
      playCelebration(soundEnabled);
      showToast(`Привычка «${newHabit.name}» создана`, { tone: 'success' });
      return newHabit;
    },
    [todayIso, soundEnabled, showToast]
  );

  const addHabitPack = useCallback(
    (pack: HabitPack) => {
      const existingNames = new Set(state.habits.map((h) => h.name.trim().toLowerCase()));
      const toAdd = pack.habits.filter((d) => !existingNames.has(d.name.trim().toLowerCase()));

      if (toAdd.length === 0) {
        showToast(`Все привычки из набора «${pack.title}» уже добавлены`, { tone: 'default' });
        playTap(soundEnabled);
        return 0;
      }

      const created: Habit[] = toAdd.map((draft) => ({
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
      }));

      setState((prev) => {
        const nextCompletions = { ...prev.completions };
        for (const h of created) {
          nextCompletions[h.id] = {};
        }
        return {
          ...prev,
          habits: [...prev.habits, ...created],
          completions: nextCompletions,
        };
      });

      playCelebration(soundEnabled);
      showToast(`Добавлено привычек из «${pack.title}»: ${created.length}`, { tone: 'success' });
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
      playComplete(soundEnabled);
      showToast('Изменения сохранены', { tone: 'success' });
    },
    [soundEnabled, showToast]
  );

  const archiveHabit = useCallback(
    (habitId: string, archived: boolean) => {
      const targetHabit = state.habits.find((h) => h.id === habitId);
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived } : h)),
      }));
      playTap(soundEnabled);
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
    [state.habits, soundEnabled, showToast]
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

      playTap(soundEnabled);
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
        playComplete(soundEnabled);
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
    [soundEnabled, showToast]
  );

  const loadDemoData = useCallback(() => {
    const previous = state;
    const demo = createSeedState(todayIso);
    setState(demo);
    setSelectedDate(todayIso);
    playComplete(soundEnabled);
    showToast('Демо-данные загружены', {
      tone: 'success',
      undoAction: () => setState(previous),
    });
  }, [state, todayIso, soundEnabled, showToast]);

  const resetAllData = useCallback(() => {
    const previous = state;
    setState(createEmptyState());
    setSelectedDate(todayIso);
    playTap(soundEnabled);
    showToast('Все данные очищены', {
      undoAction: () => setState(previous),
    });
  }, [state, todayIso, soundEnabled, showToast]);

  return {
    todayIso,
    state,
    selectedDate,
    setSelectedDate,
    themeMode,
    setThemeMode,
    isDark,
    toggleTheme,
    soundEnabled,
    toggleSound,
    toast,
    dismissToast,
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
    loadDemoData,
    resetAllData,
  };
}
