import type { LatestReleaseInfo, ReleaseAssetInfo } from './releases';
import { detectPlatform } from './releases';

export interface UpdateProgress {
  percent: number; // 0..100 or -1 when unknown
  downloadedBytes: number;
  totalBytes: number;
}

export type UpdateInstallStatus = 'installing' | 'restarting' | 'permission_required' | 'opened_browser';

export interface DesktopUpdaterBridge {
  platform: string;
  isAppImage: boolean;
  downloadAndInstallUpdate: (url: string, fileName: string) => Promise<{ status: string; path?: string }>;
  onUpdateProgress: (cb: (progress: UpdateProgress) => void) => () => void;
}

interface CapacitorPluginHandle {
  downloadAndInstall: (options: { url: string; fileName: string }) => Promise<{ status: string; path?: string }>;
  installCached: (options?: { path?: string }) => Promise<{ status: string; path?: string }>;
  addListener?: (
    eventName: 'downloadProgress',
    cb: (progress: UpdateProgress) => void
  ) => Promise<{ remove: () => void }> | { remove: () => void };
}

interface WindowWithNative {
  __CADENCE_DESKTOP__?: DesktopUpdaterBridge;
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      CadenceUpdater?: CapacitorPluginHandle;
    };
  };
}

export function parseSemver(version: string): [number, number, number] | null {
  const cleaned = version.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function isNewerVersion(latestTag: string, currentVersion: string): boolean {
  const latest = parseSemver(latestTag);
  const current = parseSemver(currentVersion);
  if (!latest || !current) return false;
  for (let i = 0; i < 3; i += 1) {
    if (latest[i] > current[i]) return true;
    if (latest[i] < current[i]) return false;
  }
  return false;
}

export function getDesktopBridge(): DesktopUpdaterBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as WindowWithNative).__CADENCE_DESKTOP__ ?? null;
}

export function getAndroidUpdaterPlugin(): CapacitorPluginHandle | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as WindowWithNative).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.CadenceUpdater ?? null;
}

export function canInAppInstall(): boolean {
  return Boolean(getDesktopBridge() || getAndroidUpdaterPlugin());
}

export function pickReleaseAssetForRuntime(
  release: LatestReleaseInfo
): { asset: ReleaseAssetInfo; platformLabel: string } | null {
  const desktop = getDesktopBridge();
  if (desktop) {
    if (desktop.platform === 'win32' && release.windowsSetup) {
      return { asset: release.windowsSetup, platformLabel: 'Windows (.exe)' };
    }
    if (desktop.platform === 'linux') {
      if (desktop.isAppImage && release.linuxAppImage) {
        return { asset: release.linuxAppImage, platformLabel: 'Linux AppImage' };
      }
      if (release.linuxDeb) {
        return { asset: release.linuxDeb, platformLabel: 'Linux (.deb)' };
      }
      if (release.linuxAppImage) {
        return { asset: release.linuxAppImage, platformLabel: 'Linux AppImage' };
      }
    }
  }

  if (getAndroidUpdaterPlugin() && release.androidApk) {
    return { asset: release.androidApk, platformLabel: 'Android APK' };
  }

  const os = detectPlatform();
  if (os === 'android' && release.androidApk) {
    return { asset: release.androidApk, platformLabel: 'Android APK' };
  }
  if (os === 'windows' && release.windowsSetup) {
    return { asset: release.windowsSetup, platformLabel: 'Windows (.exe)' };
  }
  if (os === 'linux' && release.linuxAppImage) {
    return { asset: release.linuxAppImage, platformLabel: 'Linux AppImage' };
  }
  return null;
}

export async function triggerInAppUpdate(
  asset: ReleaseAssetInfo,
  onProgress: (progress: UpdateProgress) => void
): Promise<UpdateInstallStatus> {
  const androidPlugin = getAndroidUpdaterPlugin();
  if (androidPlugin) {
    let removeListener: (() => void) | null = null;
    if (typeof androidPlugin.addListener === 'function') {
      const handle = await androidPlugin.addListener('downloadProgress', onProgress);
      removeListener = () => handle.remove();
    }
    try {
      const res = await androidPlugin.downloadAndInstall({
        url: asset.url,
        fileName: asset.name,
      });
      if (res?.status === 'permission_required') {
        return 'permission_required';
      }
      return 'installing';
    } finally {
      removeListener?.();
    }
  }

  const desktop = getDesktopBridge();
  if (desktop) {
    const unsubscribe = desktop.onUpdateProgress(onProgress);
    try {
      const res = await desktop.downloadAndInstallUpdate(asset.url, asset.name);
      return res?.status === 'restarting' ? 'restarting' : 'installing';
    } finally {
      unsubscribe();
    }
  }

  window.open(asset.url, '_blank', 'noopener,noreferrer');
  return 'opened_browser';
}

export async function triggerCachedAndroidInstall(): Promise<UpdateInstallStatus> {
  const androidPlugin = getAndroidUpdaterPlugin();
  if (!androidPlugin) {
    throw new Error('Android updater plugin unavailable');
  }
  const res = await androidPlugin.installCached();
  return res?.status === 'permission_required' ? 'permission_required' : 'installing';
}
