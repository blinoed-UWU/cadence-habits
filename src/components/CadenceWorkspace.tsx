import { useCallback, useState } from 'react';
import type { Habit, HabitDraft, ViewTab } from '../types/habit';
import { addDays } from '../lib/dates';
import { getDaySummary, getRhythmRank } from '../lib/analytics';
import { playTap } from '../lib/sound';
import { useHabitStore } from '../hooks/useHabitStore';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { OnboardingView } from './OnboardingView';
import { AppShell } from './AppShell';
import { UpdateBanner } from './UpdateBanner';
import { TodayView } from './TodayView';
import { FocusView } from './FocusView';
import { InsightsView } from './InsightsView';
import { ManageHabitsView } from './ManageHabitsView';
import { HabitDetailSheet } from './HabitDetailSheet';
import { HabitModal } from './HabitModal';
import { RoutineRunnerModal } from './RoutineRunnerModal';
import { Toast } from './Toast';

interface CadenceWorkspaceProps {
  onBackToShowcase?: () => void;
}

export function CadenceWorkspace({ onBackToShowcase }: CadenceWorkspaceProps) {
  const store = useHabitStore();
  const updater = useAppUpdater(true);
  const [activeTab, setActiveTab] = useState<ViewTab>('today');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [routineQueue, setRoutineQueue] = useState<Habit[] | null>(null);

  const summary = getDaySummary(store.state.habits, store.state.completions, store.selectedDate);
  const rank = getRhythmRank(
    store.state.habits,
    store.state.completions,
    store.state.focusMinutesByDate,
    store.todayIso
  );
  const todayFocusMinutes = store.state.focusMinutesByDate?.[store.todayIso] ?? 0;
  const detailHabit = detailHabitId
    ? (store.state.habits.find((h) => h.id === detailHabitId) ?? null)
    : null;

  const handleChangeTab = useCallback(
    (tab: ViewTab) => {
      if (tab === activeTab) return;
      playTap(store.soundEnabled);
      setActiveTab(tab);
    },
    [activeTab, store.soundEnabled]
  );

  const openNewModal = useCallback(() => {
    playTap(store.soundEnabled);
    setEditingHabit(null);
    setModalOpen(true);
  }, [store.soundEnabled]);

  const openEditModal = useCallback(
    (habit: Habit) => {
      playTap(store.soundEnabled);
      setEditingHabit(habit);
      setModalOpen(true);
    },
    [store.soundEnabled]
  );

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingHabit(null);
  }, []);

  const handleModalSubmit = useCallback(
    (draft: HabitDraft) => {
      if (editingHabit) {
        store.updateHabit(editingHabit.id, draft);
      } else {
        store.createHabit(draft);
      }
    },
    [editingHabit, store]
  );

  const handleShiftDay = useCallback(
    (delta: number) => store.setSelectedDate((prev) => addDays(prev, delta)),
    [store]
  );

  const handleJumpToday = useCallback(
    () => store.setSelectedDate(store.todayIso),
    [store]
  );

  const handleEscape = useCallback(() => {
    if (routineQueue) setRoutineQueue(null);
    else if (modalOpen) closeModal();
    else if (detailHabitId) setDetailHabitId(null);
  }, [routineQueue, modalOpen, detailHabitId, closeModal]);

  useKeyboardShortcuts({
    onNewHabit: openNewModal,
    onChangeTab: handleChangeTab,
    onShiftDay: handleShiftDay,
    onJumpToday: handleJumpToday,
    onToggleTheme: store.toggleTheme,
    onEscape: handleEscape,
    disabled: modalOpen || Boolean(routineQueue) || !store.state.onboarded,
  });

  if (!store.state.onboarded) {
    return (
      <>
        <OnboardingView
          onComplete={(drafts) => {
            store.completeOnboarding(drafts);
            setActiveTab('today');
          }}
          onAddCustom={openNewModal}
        />
        <HabitModal
          open={modalOpen}
          editingHabit={null}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
        />
      </>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={handleChangeTab}
      summary={summary}
      rank={rank}
      onNewHabit={openNewModal}
      onBackToShowcase={onBackToShowcase}
    >
      <UpdateBanner
        visible={updater.showBanner}
        update={updater.updateAvailable}
        canAutoInstall={updater.canAutoInstall}
        downloading={updater.downloading}
        progress={updater.progress}
        statusText={updater.statusText}
        needsInstallPermission={updater.needsInstallPermission}
        onInstall={() => void updater.installUpdate()}
        onRetryCachedInstall={() => void updater.retryCachedInstall()}
        onDismiss={updater.dismissUpdate}
      />

      {activeTab === 'today' && (
        <TodayView
          habits={store.state.habits}
          completions={store.state.completions}
          moods={store.state.moods}
          freezes={store.state.freezes}
          rank={rank}
          todayFocusMinutes={todayFocusMinutes}
          selectedDate={store.selectedDate}
          todayIso={store.todayIso}
          isDark={store.isDark}
          soundEnabled={store.soundEnabled}
          onSelectDate={(iso) => {
            playTap(store.soundEnabled);
            store.setSelectedDate(iso);
          }}
          onToggleHabit={(habitId) => store.toggleHabit(habitId, store.selectedDate)}
          onStepHabit={(habitId, delta) => store.stepHabitValue(habitId, store.selectedDate, delta)}
          onToggleFreeze={store.toggleFreeze}
          onSetMood={(level) => store.setMood(store.selectedDate, level)}
          onOpenDetail={setDetailHabitId}
          onNewHabit={openNewModal}
          onCompleteFocusSession={store.logFocusSession}
          onOpenFocusTab={() => handleChangeTab('focus')}
          onStartRoutine={(incomplete) => {
            playTap(store.soundEnabled);
            setRoutineQueue(incomplete);
          }}
        />
      )}

      {activeTab === 'focus' && (
        <FocusView
          habits={store.state.habits}
          isDark={store.isDark}
          soundEnabled={store.soundEnabled}
          todayFocusMinutes={todayFocusMinutes}
          onCompleteSession={store.logFocusSession}
        />
      )}

      {activeTab === 'insights' && (
        <InsightsView
          habits={store.state.habits}
          completions={store.state.completions}
          moods={store.state.moods}
          freezes={store.state.freezes}
          focusMinutesByDate={store.state.focusMinutesByDate}
          selectedDate={store.selectedDate}
          todayIso={store.todayIso}
          isDark={store.isDark}
          onSetMood={(level) => store.setMood(store.selectedDate, level)}
          onOpenDetail={setDetailHabitId}
        />
      )}

      {activeTab === 'manage' && (
        <ManageHabitsView
          state={store.state}
          isDark={store.isDark}
          onToggleTheme={store.toggleTheme}
          soundEnabled={store.soundEnabled}
          onToggleSound={store.toggleSound}
          onEditHabit={openEditModal}
          onArchiveHabit={store.archiveHabit}
          onDeleteHabit={store.deleteHabit}
          onReorderHabit={store.reorderHabit}
          onAddPack={store.addHabitPack}
          onImport={store.importState}
          onResetAll={store.resetAllData}
          updater={updater}
        />
      )}

      <HabitDetailSheet
        habit={detailHabit}
        completions={store.state.completions}
        notes={store.state.notes}
        freezes={store.state.freezes}
        selectedDate={store.selectedDate}
        todayIso={store.todayIso}
        isDark={store.isDark}
        onClose={() => setDetailHabitId(null)}
        onEdit={openEditModal}
        onArchive={store.archiveHabit}
        onDelete={store.deleteHabit}
        onSaveNote={store.setHabitNote}
      />

      <HabitModal
        open={modalOpen}
        editingHabit={editingHabit}
        onClose={closeModal}
        onSubmit={handleModalSubmit}
      />

      <RoutineRunnerModal
        open={Boolean(routineQueue)}
        habits={routineQueue ?? []}
        isDark={store.isDark}
        soundEnabled={store.soundEnabled}
        onCompleteHabit={(habitId) => store.toggleHabit(habitId, store.selectedDate)}
        onClose={() => setRoutineQueue(null)}
      />

      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </AppShell>
  );
}
