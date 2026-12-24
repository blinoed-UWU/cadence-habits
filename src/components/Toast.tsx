import { X } from '@phosphor-icons/react';
import type { ToastMessage } from '../hooks/useHabitStore';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[76px] z-50 flex justify-center px-4 md:bottom-6"
      role="status"
      aria-live="polite"
    >
      <div
        key={toast.id}
        className="toast-enter card-elevated pointer-events-auto flex max-w-[420px] items-center gap-3 rounded-full px-4 py-2.5 text-[13.5px] font-medium text-[var(--text-primary)]"
      >
        <span className="truncate">{toast.text}</span>
        {toast.undoAction && (
          <button
            type="button"
            onClick={() => {
              toast.undoAction?.();
              onDismiss();
            }}
            className="pressable shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[12.5px] font-semibold text-[var(--accent)]"
          >
            Отменить
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Закрыть"
          className="pressable flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)]"
        >
          <X size={13} weight="bold" />
        </button>
      </div>
    </div>
  );
}
