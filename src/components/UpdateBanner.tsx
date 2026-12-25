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
      className="view-enter mb-4 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--bg-surface)] px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent)]"
            aria-hidden="true"
          >
            {needsInstallPermission ? (
              <ShieldCheck size={16} weight="regular" />
            ) : (
              <ArrowCircleDown size={16} weight="regular" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
              Доступна Cadence <span className="font-mono text-[12px]">{update.release.tagName}</span>
            </p>
            <p className="truncate text-[12px] text-[var(--text-secondary)]">
              {statusText ??
                `${update.platformLabel}${update.asset.sizeLabel ? ` / ${update.asset.sizeLabel}` : ''}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {needsInstallPermission ? (
            <button
              type="button"
              onClick={onRetryCachedInstall}
              className="pressable h-8 rounded-[8px] bg-[var(--success-fill)] px-3.5 text-[13px] font-medium text-[#10100F]"
            >
              Установить
            </button>
          ) : (
            <button
              type="button"
              disabled={downloading}
              onClick={onInstall}
              className="pressable h-8 rounded-[8px] bg-[var(--accent)] px-3.5 text-[13px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {downloading
                ? progress && progress.percent >= 0
                  ? `${progress.percent}%`
                  : 'Загрузка'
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
              className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)]"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {downloading && (
        <div className="mt-3 h-1 w-full overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
          <div
            className="h-full rounded-[2px] bg-[var(--accent)] transition-[transform] duration-150 ease-out origin-left"
            style={{
              transform: `scaleX(${Math.max(0.04, Math.min(1, (progress && progress.percent >= 0 ? progress.percent : 30) / 100))})`,
            }}
          />
        </div>
      )}
    </aside>
  );
}
