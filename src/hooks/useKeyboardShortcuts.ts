import { useEffect } from 'react';
import type { ViewTab } from '../types/habit';

interface ShortcutOptions {
  onNewHabit: () => void;
  onChangeTab: (tab: ViewTab) => void;
  onShiftDay: (delta: number) => void;
  onJumpToday: () => void;
  onToggleTheme: () => void;
  onEscape: () => void;
  disabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useKeyboardShortcuts({
  onNewHabit,
  onChangeTab,
  onShiftDay,
  onJumpToday,
  onToggleTheme,
  onEscape,
  disabled = false,
}: ShortcutOptions) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onEscape();
        return;
      }

      if (disabled) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      const key = event.key.toLowerCase();
      if (key === 'n' || key === 'т') {
        event.preventDefault();
        onNewHabit();
      } else if (key === '1') {
        event.preventDefault();
        onChangeTab('today');
      } else if (key === '2') {
        event.preventDefault();
        onChangeTab('focus');
      } else if (key === '3') {
        event.preventDefault();
        onChangeTab('insights');
      } else if (key === '4') {
        event.preventDefault();
        onChangeTab('manage');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onShiftDay(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onShiftDay(1);
      } else if (key === 't' || key === 'е') {
        event.preventDefault();
        onJumpToday();
      } else if (key === 'd' || key === 'в') {
        event.preventDefault();
        onToggleTheme();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewHabit, onChangeTab, onShiftDay, onJumpToday, onToggleTheme, onEscape, disabled]);
}
