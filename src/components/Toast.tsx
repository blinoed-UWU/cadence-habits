import { AnimatePresence, motion } from 'motion/react';
import { X } from '@phosphor-icons/react';
import type { ToastMessage } from '../hooks/useHabitStore';
import { SPRING_CALM } from '../lib/motion';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={SPRING_CALM}
            className="pointer-events-auto flex max-w-[440px] items-center gap-3 rounded-full bg-[#1B1F2A] px-4 py-2.5 text-[13.5px] font-medium text-[#F0F2F6] shadow-[var(--shadow-toast)] ring-1 ring-white/10"
          >
            <span className="truncate">{toast.text}</span>
            {toast.undoAction && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  toast.undoAction?.();
                  onDismiss();
                }}
                className="shrink-0 rounded-full bg-white/12 px-2.5 py-0.5 text-[12.5px] font-semibold text-[#67AAFF] hover:bg-white/20"
              >
                Отменить
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onDismiss}
              aria-label="Закрыть уведомление"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/65 hover:bg-white/12 hover:text-white"
            >
              <X size={13} weight="bold" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
