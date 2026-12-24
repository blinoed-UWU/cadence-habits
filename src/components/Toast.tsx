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
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        key={toast.id}
        className="toast-enter pointer-events-auto flex max-w-[440px] items-center gap-3 rounded-full bg-[#1D1D1F] px-4 py-2.5 text-[13.5px] font-medium text-white shadow-[var(--shadow-toast)] dark:bg-[#2C2C2E]"
      >
        <span className="truncate">{toast.text}</span>
        {toast.undoAction && (
          <button
            type="button"
            onClick={() => {
              toast.undoAction?.();
              onDismiss();
            }}
            className="pressable shrink-0 rounded-full bg-white/14 px-2.5 py-0.5 text-[12.5px] font-semibold text-[#54ADFF] hover:bg-white/22"
          >
            Отменить
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Закрыть уведомление"
          className="pressable flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/12 hover:text-white"
        >
          <X size={13} weight="bold" />
        </button>
      </div>
    </div>
  );
}
