import { useCallback, useEffect, useState } from 'react';
import {
  APP_VERSION,
  fetchLatestRelease,
  type LatestReleaseInfo,
  type ReleaseAssetInfo,
} from '../lib/releases';
import {
  canInAppInstall,
  isNewerVersion,
  pickReleaseAssetForRuntime,
  triggerCachedAndroidInstall,
  triggerInAppUpdate,
  type UpdateProgress,
} from '../lib/updater';

const DISMISSED_KEY = 'cadence.update.dismissed.v1';

export interface AvailableUpdate {
  release: LatestReleaseInfo;
  asset: ReleaseAssetInfo;
  platformLabel: string;
}

export function useAppUpdater(enabled: boolean) {
  const [updateAvailable, setUpdateAvailable] = useState<AvailableUpdate | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [needsInstallPermission, setNeedsInstallPermission] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [lastCheckMessage, setLastCheckMessage] = useState<string | null>(null);

  const checkForUpdates = useCallback(async (manual = false) => {
    setChecking(true);
    if (manual) setLastCheckMessage(null);
    try {
      const release = await fetchLatestRelease();
      if (!release) {
        if (manual) setLastCheckMessage('Не удалось связаться с GitHub. Попробуйте позже.');
        return;
      }

      if (!isNewerVersion(release.tagName, APP_VERSION)) {
        setUpdateAvailable(null);
        if (manual) setLastCheckMessage(`Установлена последняя версия (v${APP_VERSION}).`);
        return;
      }

      const picked = pickReleaseAssetForRuntime(release);
      if (!picked) {
        if (manual) {
          setLastCheckMessage(`Вышла ${release.tagName}, но файл для этой системы ещё не найден.`);
        }
        return;
      }

      setUpdateAvailable({
        release,
        asset: picked.asset,
        platformLabel: picked.platformLabel,
      });

      if (manual) {
        setDismissed(false);
        setLastCheckMessage(`Доступно обновление ${release.tagName} (${picked.asset.sizeLabel}).`);
      } else {
        try {
          const prev = sessionStorage.getItem(DISMISSED_KEY);
          if (prev === release.tagName) setDismissed(true);
        } catch {
          // Ignore storage restrictions.
        }
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      void checkForUpdates(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [enabled, checkForUpdates]);

  const installUpdate = useCallback(async () => {
    if (!updateAvailable || downloading) return;
    setDownloading(true);
    setNeedsInstallPermission(false);
    setProgress({ percent: 0, downloadedBytes: 0, totalBytes: updateAvailable.asset.sizeBytes });
    setStatusText('Скачивание обновления...');

    try {
      const status = await triggerInAppUpdate(updateAvailable.asset, (p) => {
        setProgress(p);
        setStatusText(p.percent >= 0 ? `Скачивание ${p.percent}%...` : 'Скачивание...');
      });

      if (status === 'permission_required') {
        setNeedsInstallPermission(true);
        setStatusText('Разрешите установку из Cadence и нажмите «Установить».');
      } else if (status === 'restarting') {
        setStatusText('Обновление установлено, перезапуск...');
      } else if (status === 'installing') {
        setStatusText('Открываем установщик...');
      } else {
        setStatusText('Загрузка открыта в браузере.');
      }
    } catch (err) {
      setStatusText(
        err instanceof Error
          ? `Ошибка обновления: ${err.message}`
          : 'Не удалось скачать обновление.'
      );
    } finally {
      setDownloading(false);
    }
  }, [updateAvailable, downloading]);

  const retryCachedInstall = useCallback(async () => {
    try {
      const status = await triggerCachedAndroidInstall();
      if (status === 'permission_required') {
        setStatusText('Разрешение всё ещё отключено — включите его в настройках.');
      } else {
        setNeedsInstallPermission(false);
        setStatusText('Открываем установщик...');
      }
    } catch (err) {
      setStatusText(err instanceof Error ? err.message : 'Не удалось запустить установку.');
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setDismissed(true);
    if (updateAvailable) {
      try {
        sessionStorage.setItem(DISMISSED_KEY, updateAvailable.release.tagName);
      } catch {
        // Ignore storage restrictions.
      }
    }
  }, [updateAvailable]);

  return {
    currentVersion: APP_VERSION,
    canAutoInstall: canInAppInstall(),
    updateAvailable,
    showBanner: Boolean(updateAvailable && !dismissed),
    checking,
    downloading,
    progress,
    statusText,
    needsInstallPermission,
    lastCheckMessage,
    checkForUpdates,
    installUpdate,
    retryCachedInstall,
    dismissUpdate,
  };
}
