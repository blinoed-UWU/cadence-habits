import { AnimatePresence, motion } from 'motion/react';
import { ArrowCircleDown, ShieldCheck, X } from '@phosphor-icons/react';
import type { AvailableUpdate } from '../hooks/useAppUpdater';
import type { UpdateProgress } from '../lib/updater';
import { SPRING_LIQUID } from '../lib/motion';

interface UpdateBannerProps {
  visible: boolean;
  update: AvailableUpdate | null;
  canAutoInstall: boolean;
  downloading: boolean;
  progress: UpdateProgress | null;
  statusText: string | null;
  needsInstallPermission: boolean;
  onInstall: () => void;
  onRetryCachedInstall: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  visible,
  update,
  canAutoInstall,
  downloading,
  progress,
  statusText,
  needsInstallPermission,
  onInstall,
  onRetryCachedInstall,
  onDismiss,
}: UpdateBannerProps) {
  return (
    <AnimatePresence>
      {visible && update && (
        <motion.aside
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -14, scale: 0.96, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, scale: 0.96, filter: 'blur(4px)' }}
          transition={SPRING_LIQUID}
          className="liquid-glass-elevated mb-4 overflow-hidden rounded-[22px] p-4 sm:mb-5 sm:p-4.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]"
                aria-hidden="true"
              >
                {needsInstallPermission ? (
                  <ShieldCheck size={20} weight="fill" />
                ) : (
                  <ArrowCircleDown size={22} weight="fill" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-semibold text-[var(--text-primary)]">
                  Доступна Cadence {update.release.tagName}
                </p>
                <p className="truncate text-[12.5px] text-[var(--text-secondary)]">
                  {statusText ??
                    `${update.platformLabel}${update.asset.sizeLabel ? ` · ${update.asset.sizeLabel}` : ''}`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {needsInstallPermission ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onRetryCachedInstall}
                  className="h-9 rounded-full bg-[var(--success)] px-4 text-[13px] font-semibold text-[#07130C]"
                >
                  Установить
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  disabled={downloading}
                  whileTap={{ scale: 0.94 }}
                  onClick={onInstall}
                  className="h-9 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-70"
                >
                  {downloading
                    ? progress && progress.percent >= 0
                      ? `${progress.percent}%`
                      : 'Загрузка...'
                    : canAutoInstall
                      ? 'Обновить'
                      : 'Скачать'}
                </motion.button>
              )}

              {!downloading && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={onDismiss}
                  aria-label="Скрыть уведомление об обновлении"
                  className="hover-surface flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X size={15} weight="bold" />
                </motion.button>
              )}
            </div>
          </div>

          {(downloading || (progress && progress.percent > 0 && progress.percent < 100)) && (
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
              <motion.div
                className="h-full rounded-full bg-[var(--accent)]"
                initial={{ width: '4%' }}
                animate={{
                  width: `${progress && progress.percent >= 0 ? Math.max(4, progress.percent) : 35}%`,
                }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
