import { useCallback, useState } from 'react';
import type { Habit, HabitDraft, ViewTab } from './types/habit';
import { addDays } from './lib/dates';
import { useHabitStore } from './hooks/useHabitStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Header } from './components/Header';
import { TodayView } from './components/TodayView';
import { InsightsView } from './components/InsightsView';
import { ManageHabitsView } from './components/ManageHabitsView';
import { HabitDetailSheet } from './components/HabitDetailSheet';
import { HabitModal } from './components/HabitModal';
import { Toast } from './components/Toast';

export function App() {
  const store = useHabitStore();
  const [activeTab, setActiveTab] = useState<ViewTab>('today');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);

  const detailHabit = detailHabitId
    ? (store.state.habits.find((h) => h.id === detailHabitId) ?? null)
    : null;

  const openNewModal = useCallback(() => {
    setEditingHabit(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  }, []);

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
    (delta: number) => {
      store.setSelectedDate((prev) => addDays(prev, delta));
    },
    [store]
  );

  const handleJumpToday = useCallback(() => {
    store.setSelectedDate(store.todayIso);
  }, [store]);

  const handleEscape = useCallback(() => {
    if (modalOpen) {
      closeModal();
    } else if (detailHabitId) {
      setDetailHabitId(null);
    }
  }, [modalOpen, detailHabitId, closeModal]);

  useKeyboardShortcuts({
    onNewHabit: openNewModal,
    onChangeTab: setActiveTab,
    onShiftDay: handleShiftDay,
    onJumpToday: handleJumpToday,
    onToggleTheme: store.toggleTheme,
    onEscape: handleEscape,
    disabled: modalOpen,
  });

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isDark={store.isDark}
        onToggleTheme={store.toggleTheme}
        onNewHabit={openNewModal}
      />

      <main className="mx-auto max-w-[960px] px-4 pt-6 pb-20 sm:px-6 sm:pt-8">
        {activeTab === 'today' && (
          <TodayView
            habits={store.state.habits}
            completions={store.state.completions}
            selectedDate={store.selectedDate}
            todayIso={store.todayIso}
            isDark={store.isDark}
            onSelectDate={store.setSelectedDate}
            onToggleHabit={(habitId) => store.toggleHabit(habitId, store.selectedDate)}
            onStepHabit={(habitId, delta) =>
              store.stepHabitValue(habitId, store.selectedDate, delta)
            }
            onOpenDetail={setDetailHabitId}
            onNewHabit={openNewModal}
            onLoadDemo={store.loadDemoData}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsView
            habits={store.state.habits}
            completions={store.state.completions}
            todayIso={store.todayIso}
            isDark={store.isDark}
            onOpenDetail={setDetailHabitId}
          />
        )}

        {activeTab === 'manage' && (
          <ManageHabitsView
            state={store.state}
            isDark={store.isDark}
            onNewHabit={openNewModal}
            onEditHabit={openEditModal}
            onArchiveHabit={store.archiveHabit}
            onDeleteHabit={store.deleteHabit}
            onReorderHabit={store.reorderHabit}
            onImport={store.importState}
            onLoadDemo={store.loadDemoData}
            onResetAll={store.resetAllData}
          />
        )}
      </main>

      <footer className="mx-auto max-w-[960px] px-4 pb-10 text-center text-[12px] text-[var(--text-tertiary)] sm:px-6">
        Cadence хранит все данные локально в вашем браузере
      </footer>

      <HabitDetailSheet
        habit={detailHabit}
        completions={store.state.completions}
        notes={store.state.notes}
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

      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </div>
  );
}

export default App;
