import { ArrowCircleDown, ShieldCheck, X } from '@phosphor-icons/react';
import type { AvailableUpdate } from '../hooks/useAppUpdater';
import type { UpdateProgress } from '../lib/updater';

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
  if (!visible || !update) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="view-enter mb-4 rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"
            aria-hidden="true"
          >
            {needsInstallPermission ? (
              <ShieldCheck size={19} weight="fill" />
            ) : (
              <ArrowCircleDown size={20} weight="fill" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
              Доступна Cadence {update.release.tagName}
            </p>
            <p className="truncate text-[12px] text-[var(--text-secondary)]">
              {statusText ??
                `${update.platformLabel}${update.asset.sizeLabel ? ` · ${update.asset.sizeLabel}` : ''}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {needsInstallPermission ? (
            <button
              type="button"
              onClick={onRetryCachedInstall}
              className="pressable h-8 rounded-full bg-[var(--success-fill)] px-3.5 text-[12.5px] font-semibold text-[#06140b]"
            >
              Установить
            </button>
          ) : (
            <button
              type="button"
              disabled={downloading}
              onClick={onInstall}
              className="pressable h-8 rounded-full bg-[var(--accent)] px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-70"
            >
              {downloading
                ? progress && progress.percent >= 0
                  ? `${progress.percent}%`
                  : 'Загрузка...'
                : canAutoInstall
                  ? 'Обновить'
                  : 'Скачать'}
            </button>
          )}
          {!downloading && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Скрыть уведомление"
              className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)]"
            >
              <X size={15} weight="bold" />
            </button>
          )}
        </div>
      </div>

      {downloading && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-150"
            style={{
              width: `${progress && progress.percent >= 0 ? Math.max(4, progress.percent) : 30}%`,
            }}
          />
        </div>
      )}
    </aside>
  );
}
