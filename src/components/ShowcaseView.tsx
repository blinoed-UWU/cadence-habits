import { useEffect, useState } from 'react';
import {
  AndroidLogo,
  ArrowSquareOut,
  Check,
  Desktop,
  DeviceMobile,
  DownloadSimple,
  GithubLogo,
  Globe,
  LinuxLogo,
  Minus,
  Plus,
  WindowsLogo,
} from '@phosphor-icons/react';
import {
  APP_VERSION,
  GITHUB_REPO_URL,
  RELEASES_PAGE_URL,
  detectPlatform,
  fetchLatestRelease,
  type LatestReleaseInfo,
} from '../lib/releases';

interface ShowcaseViewProps {
  onOpenFullApp: () => void;
}

interface DemoHabit {
  id: string;
  name: string;
  color: string;
  kind: 'boolean' | 'counter';
  target: number;
  unit: string;
}

const SANDBOX_HABITS: DemoHabit[] = [
  { id: 'd1', name: 'Зарядка 15 мин', color: '#30D158', kind: 'boolean', target: 1, unit: '' },
  { id: 'd2', name: 'Вода', color: '#0A84FF', kind: 'counter', target: 8, unit: 'стак.' },
  { id: 'd3', name: 'Чтение', color: '#F59E0B', kind: 'counter', target: 30, unit: 'мин' },
  { id: 'd4', name: 'Сон до 23:30', color: '#5E5CE6', kind: 'boolean', target: 1, unit: '' },
];

export function ShowcaseView({ onOpenFullApp }: ShowcaseViewProps) {
  const [release, setRelease] = useState<LatestReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'phone' | 'desktop'>('desktop');
  const [demoValues, setDemoValues] = useState<Record<string, number>>({
    d1: 1,
    d2: 5,
    d3: 15,
    d4: 0,
  });

  const os = detectPlatform();

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const controller = new AbortController();
    fetchLatestRelease(controller.signal)
      .then((info) => setRelease(info))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const version = release?.tagName ?? `v${APP_VERSION}`;
  const releasesUrl = release?.htmlUrl ?? RELEASES_PAGE_URL;

  const doneCount = SANDBOX_HABITS.filter((h) => (demoValues[h.id] ?? 0) >= h.target).length;
  const totalRatio =
    SANDBOX_HABITS.reduce(
      (acc, h) => acc + Math.min(1, (demoValues[h.id] ?? 0) / h.target),
      0
    ) / SANDBOX_HABITS.length;
  const pct = Math.round(totalRatio * 100);

  const ringSize = 44;
  const ringStroke = 4;
  const ringR = (ringSize - ringStroke) / 2;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - totalRatio);

  const toggleDemo = (h: DemoHabit) => {
    setDemoValues((prev) => ({
      ...prev,
      [h.id]: (prev[h.id] ?? 0) >= h.target ? 0 : h.target,
    }));
  };

  const stepDemo = (h: DemoHabit, delta: number) => {
    setDemoValues((prev) => ({
      ...prev,
      [h.id]: Math.max(0, Math.min(h.target * 2, (prev[h.id] ?? 0) + delta)),
    }));
  };

  const primaryCta =
    os === 'android'
      ? { label: 'Скачать APK для Android', href: release?.androidApk?.url ?? '#download', ext: Boolean(release?.androidApk) }
      : os === 'windows'
        ? { label: 'Скачать для Windows', href: release?.windowsSetup?.url ?? '#download', ext: Boolean(release?.windowsSetup) }
        : os === 'linux'
          ? { label: 'Скачать для Linux', href: release?.linuxAppImage?.url ?? '#download', ext: Boolean(release?.linuxAppImage) }
          : { label: 'Скачать Cadence', href: '#download', ext: false };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Crisp Solid Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg-bar)]">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="var(--ring-track)" strokeWidth="3" />
              <circle
                cx="14"
                cy="14"
                r="11"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="52 18"
                transform="rotate(-90 14 14)"
              />
              <circle
                cx="14"
                cy="14"
                r="6"
                stroke="var(--success-fill)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="28 10"
                transform="rotate(-90 14 14)"
              />
            </svg>
            <span className="text-[15.5px] font-semibold tracking-[-0.02em]">Cadence</span>
          </a>

          <nav className="hidden items-center gap-6 text-[13.5px] font-medium text-[var(--text-secondary)] sm:flex">
            <a href="#try" className="hover:text-[var(--text-primary)]">Попробовать</a>
            <a href="#download" className="hover:text-[var(--text-primary)]">Скачать</a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-[var(--text-primary)]"
            >
              <GithubLogo size={15} aria-hidden="true" />
              GitHub
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenFullApp}
            className="pressable h-9 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold whitespace-nowrap text-white hover:bg-[var(--accent-hover)]"
          >
            Открыть веб-версию
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-[720px] px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24 sm:pb-16">
          <span className="inline-block rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)]">
            {version} · Android, Windows, Linux и Web
          </span>

          <h1 className="mt-5 text-[36px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[54px]">
            Трекер привычек без шума и лагов
          </h1>

          <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-relaxed text-[var(--text-secondary)] sm:text-[17.5px]">
            Чистый тёмный интерфейс, мгновенный отклик, настройка под себя с нуля и обновления в
            одну кнопку прямо из приложения.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href={primaryCta.href}
              {...(primaryCta.ext ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="pressable flex h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <DownloadSimple size={18} weight="bold" aria-hidden="true" />
              <span>{primaryCta.label}</span>
            </a>

            <button
              type="button"
              onClick={onOpenFullApp}
              className="pressable hover-bg flex h-12 items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 text-[15px] font-medium"
            >
              Начать в браузере
            </button>
          </div>
        </section>

        {/* Lightweight Interactive Sandbox (zero iframe, zero lag!) */}
        <section id="try" className="mx-auto max-w-[1040px] px-4 pb-20 sm:px-6 sm:pb-24">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Потапайте прямо здесь</h2>
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                Быстрый пример — ваш личный трекер откроется чистым
              </p>
            </div>

            <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('desktop')}
                className={`pressable flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium ${
                  viewMode === 'desktop' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Desktop size={14} />
                ПК
              </button>
              <button
                type="button"
                onClick={() => setViewMode('phone')}
                className={`pressable flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium ${
                  viewMode === 'phone' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <DeviceMobile size={14} />
                Телефон
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <div
              className={`w-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-canvas)] transition-all duration-200 ${
                viewMode === 'phone' ? 'max-w-[380px] rounded-[32px]' : 'max-w-[820px] rounded-2xl'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-bar)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
                    <circle cx={ringSize / 2} cy={ringSize / 2} r={ringR} fill="none" stroke="var(--ring-track)" strokeWidth={ringStroke} />
                    <circle
                      cx={ringSize / 2}
                      cy={ringSize / 2}
                      r={ringR}
                      fill="none"
                      stroke={pct >= 100 ? 'var(--success-fill)' : 'var(--accent)'}
                      strokeWidth={ringStroke}
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      strokeDashoffset={ringOffset}
                      transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                      className="ring-progress"
                    />
                  </svg>
                  <div>
                    <p className="text-[15px] font-semibold">Сегодня</p>
                    <p className="tabular-nums text-[12.5px] text-[var(--text-secondary)]">
                      {doneCount} из {SANDBOX_HABITS.length} · {pct}%
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11.5px] text-[var(--text-secondary)]">
                  Демо
                </span>
              </div>

              <div className={`space-y-2 p-4 ${viewMode === 'phone' ? '' : 'sm:grid sm:grid-cols-2 sm:gap-2.5 sm:space-y-0'}`}>
                {SANDBOX_HABITS.map((h) => {
                  const val = demoValues[h.id] ?? 0;
                  const done = val >= h.target;
                  const step = h.target >= 20 ? 5 : 1;
                  return (
                    <div
                      key={h.id}
                      className={`card flex items-center gap-3 rounded-2xl px-3.5 py-3 ${done ? 'opacity-75' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleDemo(h)}
                        aria-pressed={done}
                        aria-label={h.name}
                        className="check-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: done ? h.color : 'transparent',
                          border: `2px solid ${done ? h.color : 'var(--border-strong)'}`,
                        }}
                      >
                        {done && <Check size={17} weight="bold" className="check-bounce text-white" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-[14.5px] font-medium ${done ? 'text-[var(--text-secondary)] line-through' : ''}`}>
                          {h.name}
                        </p>
                        {h.kind === 'counter' && (
                          <p className="tabular-nums text-[12px] text-[var(--text-secondary)]">
                            {val} / {h.target} {h.unit}
                          </p>
                        )}
                      </div>

                      {h.kind === 'counter' && (
                        <div className="flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-0.5">
                          <button
                            type="button"
                            onClick={() => stepDemo(h, -step)}
                            disabled={val <= 0}
                            aria-label={`Меньше ${h.name}`}
                            className="pressable flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-30"
                          >
                            <Minus size={12} weight="bold" />
                          </button>
                          <button
                            type="button"
                            onClick={() => stepDemo(h, step)}
                            aria-label={`Больше ${h.name}`}
                            className="pressable flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-elevated)]"
                          >
                            <Plus size={12} weight="bold" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Downloads */}
        <section id="download" className="mx-auto max-w-[1040px] px-4 pb-24 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[26px] font-semibold tracking-[-0.03em] sm:text-[32px]">
                Скачать Cadence {version}
              </h2>
              <p className="mt-1 text-[14.5px] text-[var(--text-secondary)]">
                Прямые сборки для всех платформ — новые версии обновляются внутри приложения
              </p>
            </div>
            <a
              href={releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[13.5px] font-medium text-[var(--accent)] hover:underline"
            >
              Все релизы
              <ArrowSquareOut size={14} />
            </a>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <article className={`card flex flex-col rounded-2xl p-5 ${os === 'android' ? 'ring-1 ring-[var(--accent)]' : ''}`}>
              <AndroidLogo size={28} weight="fill" className="text-[#30D158]" />
              <h3 className="mt-3 text-[17px] font-semibold">Android</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">APK для телефонов (Android 8+)</p>
              <div className="mt-auto pt-5">
                <a
                  href={release?.androidApk?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex h-10 w-full items-center justify-center rounded-full bg-[var(--accent)] text-[13.5px] font-semibold text-white"
                >
                  {release?.androidApk ? `APK · ${release.androidApk.sizeLabel}` : loading ? 'Загрузка...' : 'Скачать APK'}
                </a>
              </div>
            </article>

            <article className={`card flex flex-col rounded-2xl p-5 ${os === 'windows' ? 'ring-1 ring-[var(--accent)]' : ''}`}>
              <WindowsLogo size={28} weight="fill" className="text-[#0A84FF]" />
              <h3 className="mt-3 text-[17px] font-semibold">Windows</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">Setup и Portable (.exe, x64)</p>
              <div className="mt-auto space-y-2 pt-5">
                <a
                  href={release?.windowsSetup?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex h-10 w-full items-center justify-center rounded-full bg-[var(--accent)] text-[13.5px] font-semibold text-white"
                >
                  {release?.windowsSetup ? `Setup · ${release.windowsSetup.sizeLabel}` : loading ? 'Загрузка...' : 'Скачать .exe'}
                </a>
                {release?.windowsPortable && (
                  <a
                    href={release.windowsPortable.url}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable hover-bg flex h-9 w-full items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[12.5px] font-medium"
                  >
                    Portable · {release.windowsPortable.sizeLabel}
                  </a>
                )}
              </div>
            </article>

            <article className={`card flex flex-col rounded-2xl p-5 ${os === 'linux' ? 'ring-1 ring-[var(--accent)]' : ''}`}>
              <LinuxLogo size={28} weight="fill" className="text-[#F59E0B]" />
              <h3 className="mt-3 text-[17px] font-semibold">Linux</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">AppImage и .deb (x64)</p>
              <div className="mt-auto space-y-2 pt-5">
                <a
                  href={release?.linuxAppImage?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex h-10 w-full items-center justify-center rounded-full bg-[var(--accent)] text-[13.5px] font-semibold text-white"
                >
                  {release?.linuxAppImage ? `AppImage · ${release.linuxAppImage.sizeLabel}` : loading ? 'Загрузка...' : 'AppImage'}
                </a>
                {release?.linuxDeb && (
                  <a
                    href={release.linuxDeb.url}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable hover-bg flex h-9 w-full items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[12.5px] font-medium"
                  >
                    .deb · {release.linuxDeb.sizeLabel}
                  </a>
                )}
              </div>
            </article>

            <article className="card flex flex-col rounded-2xl p-5">
              <Globe size={28} weight="fill" className="text-[#5E5CE6]" />
              <h3 className="mt-3 text-[17px] font-semibold">Web / PWA</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">Прямо в браузере без установки</p>
              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={onOpenFullApp}
                  className="pressable hover-bg flex h-10 w-full items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[13.5px] font-semibold"
                >
                  Открыть
                </button>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-4 py-7 text-[13px] text-[var(--text-tertiary)] sm:px-6">
          <span>Cadence {version} · Локальное хранение, без рекламы и серверов</span>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <GithubLogo size={15} />
            blinoed-UWU/cadence-habits
          </a>
        </div>
      </footer>
    </div>
  );
}
