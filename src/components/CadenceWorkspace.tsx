import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Habit, HabitDraft, ViewTab } from '../types/habit';
import { addDays } from '../lib/dates';
import { VIEW_TRANSITION_VARIANTS } from '../lib/motion';
import { playTap } from '../lib/sound';
import { useHabitStore } from '../hooks/useHabitStore';
import { useAppUpdater } from '../hooks/useAppUpdater';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { LiquidBackdrop } from './LiquidBackdrop';
import { Header } from './Header';
import { MobileBottomDock } from './MobileBottomDock';
import { UpdateBanner } from './UpdateBanner';
import { TodayView } from './TodayView';
import { FocusView } from './FocusView';
import { InsightsView } from './InsightsView';
import { ManageHabitsView } from './ManageHabitsView';
import { HabitDetailSheet } from './HabitDetailSheet';
import { HabitModal } from './HabitModal';
import { Toast } from './Toast';

interface CadenceWorkspaceProps {
  embedded?: boolean;
  onBackToShowcase?: () => void;
  layoutScope?: string;
}

export function CadenceWorkspace({
  embedded = false,
  onBackToShowcase,
  layoutScope = 'app',
}: CadenceWorkspaceProps) {
  const store = useHabitStore();
  const updater = useAppUpdater(!embedded);
  const [activeTab, setActiveTab] = useState<ViewTab>('today');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [focusHabitId, setFocusHabitId] = useState<string | null>(null);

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

  const handleStartFocus = useCallback(
    (habitId: string) => {
      playTap(store.soundEnabled);
      setFocusHabitId(habitId);
      setActiveTab('focus');
    },
    [store.soundEnabled]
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
    onChangeTab: handleChangeTab,
    onShiftDay: handleShiftDay,
    onJumpToday: handleJumpToday,
    onToggleTheme: store.toggleTheme,
    onEscape: handleEscape,
    disabled: modalOpen || embedded,
  });

  return (
    <div
      className={`relative text-[var(--text-primary)] ${
        embedded ? 'min-h-full' : 'min-h-dvh'
      }`}
    >
      <LiquidBackdrop />

      <Header
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        isDark={store.isDark}
        onToggleTheme={store.toggleTheme}
        soundEnabled={store.soundEnabled}
        onToggleSound={store.toggleSound}
        onNewHabit={openNewModal}
        onBackToShowcase={onBackToShowcase}
        embedded={embedded}
        layoutScope={layoutScope}
      />

      <main
        className={`mx-auto max-w-[980px] ${
          embedded
            ? 'px-3.5 pt-4 pb-28 sm:px-5 sm:pt-5 sm:pb-12'
            : 'px-4 pt-5 pb-28 sm:px-6 sm:pt-8 sm:pb-20'
        }`}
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

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={VIEW_TRANSITION_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {activeTab === 'today' && (
              <TodayView
                habits={store.state.habits}
                completions={store.state.completions}
                moods={store.state.moods}
                freezes={store.state.freezes}
                selectedDate={store.selectedDate}
                todayIso={store.todayIso}
                isDark={store.isDark}
                onSelectDate={(iso) => {
                  playTap(store.soundEnabled);
                  store.setSelectedDate(iso);
                }}
                onToggleHabit={(habitId) => store.toggleHabit(habitId, store.selectedDate)}
                onStepHabit={(habitId, delta) =>
                  store.stepHabitValue(habitId, store.selectedDate, delta)
                }
                onSetMood={(level) => store.setMood(store.selectedDate, level)}
                onToggleFreeze={store.toggleFreeze}
                onOpenDetail={setDetailHabitId}
                onStartFocus={handleStartFocus}
                onNewHabit={openNewModal}
                onLoadDemo={store.loadDemoData}
                layoutScope={layoutScope}
              />
            )}

            {activeTab === 'focus' && (
              <FocusView
                habits={store.state.habits}
                isDark={store.isDark}
                soundEnabled={store.soundEnabled}
                initialHabitId={focusHabitId}
                onCompleteSession={store.logFocusSession}
                layoutScope={layoutScope}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsView
                habits={store.state.habits}
                completions={store.state.completions}
                moods={store.state.moods}
                freezes={store.state.freezes}
                todayIso={store.todayIso}
                isDark={store.isDark}
                onOpenDetail={setDetailHabitId}
              />
            )}

            {activeTab === 'manage' && (
              <ManageHabitsView
                state={store.state}
                isDark={store.isDark}
                soundEnabled={store.soundEnabled}
                onToggleSound={store.toggleSound}
                onNewHabit={openNewModal}
                onEditHabit={openEditModal}
                onArchiveHabit={store.archiveHabit}
                onDeleteHabit={store.deleteHabit}
                onReorderHabit={store.reorderHabit}
                onAddPack={store.addHabitPack}
                onImport={store.importState}
                onLoadDemo={store.loadDemoData}
                onResetAll={store.resetAllData}
                updater={updater}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {!embedded && (
        <footer className="mx-auto hidden max-w-[980px] px-4 pb-10 text-center text-[12px] text-[var(--text-tertiary)] sm:block sm:px-6">
          Cadence {updater.currentVersion} хранит все данные локально на вашем устройстве
        </footer>
      )}

      <MobileBottomDock
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        layoutScope={layoutScope}
      />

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

      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </div>
  );
}
