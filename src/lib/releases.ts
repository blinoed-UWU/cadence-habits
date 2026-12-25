export const REPO_SLUG = 'blinoed-UWU/cadence-habits';
export const RELEASES_PAGE_URL = `https://github.com/${REPO_SLUG}/releases/latest`;
export const GITHUB_REPO_URL = `https://github.com/${REPO_SLUG}`;
export const APP_VERSION = '5.0.0';

export interface ReleaseAssetInfo {
  name: string;
  url: string;
  sizeBytes: number;
  sizeLabel: string;
}

export interface LatestReleaseInfo {
  tagName: string;
  htmlUrl: string;
  publishedAt: string | null;
  androidApk: ReleaseAssetInfo | null;
  windowsSetup: ReleaseAssetInfo | null;
  windowsPortable: ReleaseAssetInfo | null;
  linuxAppImage: ReleaseAssetInfo | null;
  linuxDeb: ReleaseAssetInfo | null;
}

export type PlatformKind = 'android' | 'windows' | 'linux' | 'web';

export function detectPlatform(): PlatformKind {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return 'web';
}

export function isNativeRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    __CADENCE_NATIVE__?: boolean;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (w.__CADENCE_NATIVE__ === true) return true;
  if (typeof w.Capacitor?.isNativePlatform === 'function' && w.Capacitor.isNativePlatform()) {
    return true;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'app';
}

export function isEmbeddedPreview(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('embedded') === '1';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} МБ`;
  return `${Math.round(bytes / 1024)} КБ`;
}

function mapAsset(raw: { name?: unknown; browser_download_url?: unknown; size?: unknown }): ReleaseAssetInfo | null {
  if (typeof raw.name !== 'string' || typeof raw.browser_download_url !== 'string') return null;
  const sizeBytes = typeof raw.size === 'number' ? raw.size : 0;
  return {
    name: raw.name,
    url: raw.browser_download_url,
    sizeBytes,
    sizeLabel: formatBytes(sizeBytes),
  };
}

export async function fetchLatestRelease(signal?: AbortSignal): Promise<LatestReleaseInfo | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_SLUG}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      published_at?: string;
      assets?: Array<{ name?: unknown; browser_download_url?: unknown; size?: unknown }>;
    };

    const assets = (data.assets ?? []).map(mapAsset).filter((a): a is ReleaseAssetInfo => a !== null);

    const find = (pred: (nameLower: string) => boolean) =>
      assets.find((a) => pred(a.name.toLowerCase())) ?? null;

    return {
      tagName: data.tag_name ?? `v${APP_VERSION}`,
      htmlUrl: data.html_url ?? RELEASES_PAGE_URL,
      publishedAt: data.published_at ?? null,
      androidApk: find((n) => n.endsWith('.apk')),
      windowsSetup: find((n) => n.endsWith('.exe') && (n.includes('setup') || n.includes('installer'))),
      windowsPortable: find((n) => n.endsWith('.exe') && n.includes('portable')),
      linuxAppImage: find((n) => n.endsWith('.appimage')),
      linuxDeb: find((n) => n.endsWith('.deb')),
    };
  } catch {
    return null;
  }
}
