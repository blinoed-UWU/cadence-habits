import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AndroidLogo,
  ArrowSquareOut,
  ArrowsOutSimple,
  ChartLineUp,
  Desktop,
  DeviceMobile,
  DownloadSimple,
  GithubLogo,
  Globe,
  LinuxLogo,
  ShieldCheck,
  Snowflake,
  Timer,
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
import { EASE_OUT_CALM, SPRING_LIQUID, SPRING_LENS } from '../lib/motion';
import { LiquidBackdrop } from './LiquidBackdrop';
import { GlassCard } from './GlassCard';

interface ShowcaseViewProps {
  onOpenFullApp: () => void;
}

type PreviewDevice = 'desktop' | 'mobile';

const FEATURES = [
  {
    title: 'Фокус-таймер с дыханием',
    description:
      'Запускайте тихие сессии на 5, 15, 25 или 45 минут. По завершении минуты автоматически засчитываются в выбранную привычку.',
    Icon: Timer,
    accent: '#4C9AFF',
  },
  {
    title: 'Заморозка серий',
    description:
      'Устал или заболел? Одна заморозка в неделю защищает серии от сброса без чувства вины и ложной статистики.',
    Icon: Snowflake,
    accent: '#56CCF2',
  },
  {
    title: 'Настроение и аналитика',
    description:
      'Отмечайте состояние одним тапом и смотрите, как ритм привычек связан с энергией. Плюс тепловая карта за 16 недель.',
    Icon: ChartLineUp,
    accent: '#34D399',
  },
  {
    title: 'Офлайн и полная приватность',
    description:
      'Никаких аккаунтов, рекламы и телеметрии. Все данные живут на вашем устройстве с резервным копированием в JSON.',
    Icon: ShieldCheck,
    accent: '#9B98FF',
  },
];

export function ShowcaseView({ onOpenFullApp }: ShowcaseViewProps) {
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [release, setRelease] = useState<LatestReleaseInfo | null>(null);
  const [loadingRelease, setLoadingRelease] = useState(true);
  const detectedOs = detectPlatform();

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const controller = new AbortController();
    fetchLatestRelease(controller.signal)
      .then((info) => {
        setRelease(info);
      })
      .finally(() => {
        setLoadingRelease(false);
      });
    return () => controller.abort();
  }, []);

  const versionLabel = release?.tagName ?? `v${APP_VERSION}`;
  const releasesUrl = release?.htmlUrl ?? RELEASES_PAGE_URL;

  const primaryCta = (() => {
    if (detectedOs === 'android') {
      return {
        label: 'Скачать APK для Android',
        href: release?.androidApk?.url ?? '#download',
        isExternal: Boolean(release?.androidApk),
      };
    }
    if (detectedOs === 'windows') {
      return {
        label: 'Скачать для Windows',
        href: release?.windowsSetup?.url ?? '#download',
        isExternal: Boolean(release?.windowsSetup),
      };
    }
    if (detectedOs === 'linux') {
      return {
        label: 'Скачать для Linux',
        href: release?.linuxAppImage?.url ?? '#download',
        isExternal: Boolean(release?.linuxAppImage),
      };
    }
    return {
      label: 'Скачать Cadence',
      href: '#download',
      isExternal: false,
    };
  })();

  return (
    <div className="relative min-h-dvh text-[var(--text-primary)]">
      <LiquidBackdrop />
      {/* Sticky Minimal Liquid Glass Header */}
      <header className="apple-glass safe-top sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 text-[var(--text-primary)]"
            aria-label="Cadence — в начало"
          >
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="var(--ring-track)" strokeWidth="2.8" />
              <circle
                cx="14"
                cy="14"
                r="11"
                stroke="var(--accent)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="52 18"
                transform="rotate(-90 14 14)"
              />
              <circle
                cx="14"
                cy="14"
                r="6"
                stroke="var(--success)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="28 10"
                transform="rotate(-90 14 14)"
              />
            </svg>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">Cadence</span>
          </a>

          <nav
            aria-label="Навигация по странице"
            className="hidden items-center gap-7 text-[13.5px] font-medium text-[var(--text-secondary)] md:flex"
          >
            <a href="#demo" className="transition-colors hover:text-[var(--text-primary)]">
              Демо
            </a>
            <a href="#features" className="transition-colors hover:text-[var(--text-primary)]">
              Возможности
            </a>
            <a href="#download" className="transition-colors hover:text-[var(--text-primary)]">
              Скачать
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-[var(--text-primary)]"
            >
              <GithubLogo size={16} aria-hidden="true" />
              GitHub
            </a>
          </nav>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onOpenFullApp}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[13px] font-medium whitespace-nowrap text-white hover:bg-[var(--accent-hover)]"
          >
            <span>Открыть трекер</span>
          </motion.button>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-[820px] px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24 sm:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT_CALM }}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-[12.5px] font-medium text-[var(--text-secondary)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
            <span>Версия {versionLabel} · Android, Windows, Linux и Web</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.06, ease: EASE_OUT_CALM }}
            className="mt-6 text-[38px] font-semibold leading-[1.08] tracking-[-0.035em] text-[var(--text-primary)] sm:text-[58px]"
          >
            Привычки в спокойном ритме
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT_CALM }}
            className="mx-auto mt-5 max-w-[560px] text-[16px] leading-[1.58] text-[var(--text-secondary)] sm:text-[18px]"
          >
            Тёмный минималистичный трекер с мягкими анимациями, фокус-таймером, защитой серий и
            полностью локальным хранением. Попробуйте прямо ниже или установите на своё устройство.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: EASE_OUT_CALM }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <motion.a
              href={primaryCta.href}
              {...(primaryCta.isExternal ? { target: '_blank', rel: 'noreferrer' } : {})}
              whileTap={{ scale: 0.96 }}
              className="flex h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-7 text-[15px] font-semibold text-white shadow-[0_10px_30px_rgba(76,154,255,0.28)] hover:bg-[var(--accent-hover)]"
            >
              <DownloadSimple size={18} weight="bold" aria-hidden="true" />
              <span>{primaryCta.label}</span>
            </motion.a>

            <motion.a
              href="#demo"
              whileTap={{ scale: 0.96 }}
              className="hover-surface flex h-12 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 text-[15px] font-medium text-[var(--text-primary)]"
            >
              <span>Потапать на сайте</span>
            </motion.a>
          </motion.div>
        </section>

        {/* Interactive Live Preview Section */}
        <section id="demo" className="mx-auto max-w-[1120px] px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[22px]">
                Живой предпросмотр приложения
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
                Это не скриншот — нажимайте на кольца, таймер, настроение и вкладки прямо здесь
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className="inline-flex items-center rounded-full bg-[var(--bg-surface)] p-1 ring-1 ring-[var(--border-hairline)]"
                role="tablist"
                aria-label="Формат экрана"
              >
                {(
                  [
                    { id: 'desktop', label: 'Десктоп', Icon: Desktop },
                    { id: 'mobile', label: 'Смартфон', Icon: DeviceMobile },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = device === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDevice(id)}
                      className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="showcase-device-pill"
                          transition={SPRING_LENS}
                          className="liquid-glass-lens absolute inset-0 rounded-full"
                        />
                      )}
                      <Icon size={14} className="relative z-10" aria-hidden="true" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onOpenFullApp}
                className="hover-surface flex h-9 items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]"
              >
                <ArrowsOutSimple size={14} aria-hidden="true" />
                <span>На весь экран</span>
              </motion.button>
            </div>
          </div>

          <div className="flex justify-center">
            <motion.div
              layout
              transition={SPRING_LIQUID}
              className={`device-frame-shadow w-full overflow-hidden bg-[var(--bg-canvas)] ${
                device === 'mobile'
                  ? 'max-w-[404px] rounded-[42px] border-[7px] border-[#1F2430]'
                  : 'max-w-[1060px] rounded-[24px] border border-white/10'
              }`}
            >
              {/* Window chrome */}
              <AnimatePresence mode="wait">
                {device === 'desktop' ? (
                  <motion.div
                    key="desktop-bar"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-10 items-center justify-between border-b border-[var(--border-hairline)] bg-[#0F1117] px-4"
                  >
                    <div className="flex items-center gap-2" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    </div>
                    <span className="text-[12px] font-medium text-[var(--text-tertiary)]">
                      Cadence — {versionLabel}
                    </span>
                    <span className="w-10" aria-hidden="true" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="mobile-notch"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-7 items-center justify-center bg-[#0B0C0F]"
                    aria-hidden="true"
                  >
                    <span className="h-4 w-24 rounded-full bg-[#1C2029]" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Live Embedded Interactive App (real viewport iframe so Desktop & Smartphone media queries are 100% authentic) */}
              <div
                className={`bg-[var(--bg-canvas)] ${
                  device === 'mobile' ? 'h-[640px]' : 'h-[660px]'
                }`}
              >
                <iframe
                  src="./?mode=app&embedded=1"
                  title="Интерактивный предпросмотр Cadence"
                  className="h-full w-full border-0 bg-[var(--bg-canvas)]"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Feature Bento */}
        <section id="features" className="mx-auto max-w-[1120px] px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="mb-10 max-w-[540px]">
            <h2 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[36px]">
              Ничего лишнего, только то, что держит темп
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--text-secondary)]">
              Каждый экран сделан так, чтобы не перегружать глаза вечером и отвечать на нажатия
              мягким физическим откликом.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ title, description, Icon, accent }, idx) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_CALM }}
              >
                <GlassCard as="article" interactive className="h-full rounded-[28px] p-6 sm:p-7">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${accent}24`, color: accent }}
                    aria-hidden="true"
                  >
                    <Icon size={22} weight="fill" />
                  </span>
                  <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                    {title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                    {description}
                  </p>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Downloads */}
        <section id="download" className="mx-auto max-w-[1120px] px-4 pb-24 sm:px-6 sm:pb-32">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[540px]">
              <h2 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)] sm:text-[36px]">
                Скачать Cadence {versionLabel}
              </h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--text-secondary)]">
                Нативные сборки собираются автоматически в GitHub Actions и публикуются в Releases.
              </p>
            </div>

            <a
              href={releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="pressable inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--accent)] hover:underline"
            >
              <span>Все релизы на GitHub</span>
              <ArrowSquareOut size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Android */}
            <motion.article
              whileHover={{ y: -4 }}
              transition={SPRING_LIQUID}
              className={`surface-card flex flex-col rounded-[26px] p-6 ${
                detectedOs === 'android' ? 'ring-1 ring-[var(--accent)]/50' : ''
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#34D399]/14 text-[#34D399]">
                <AndroidLogo size={24} weight="fill" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[18px] font-semibold text-[var(--text-primary)]">Android</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Установочный файл APK (Android 8+)
              </p>
              <div className="mt-auto pt-6 space-y-2">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={release?.androidApk?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] text-[13.5px] font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  <DownloadSimple size={15} weight="bold" aria-hidden="true" />
                  <span>
                    {release?.androidApk
                      ? `APK · ${release.androidApk.sizeLabel}`
                      : loadingRelease
                        ? 'Поиск сборки...'
                        : 'Скачать APK'}
                  </span>
                </motion.a>
              </div>
            </motion.article>

            {/* Windows */}
            <motion.article
              whileHover={{ y: -4 }}
              transition={SPRING_LIQUID}
              className={`surface-card flex flex-col rounded-[26px] p-6 ${
                detectedOs === 'windows' ? 'ring-1 ring-[var(--accent)]/50' : ''
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4C9AFF]/14 text-[#4C9AFF]">
                <WindowsLogo size={24} weight="fill" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[18px] font-semibold text-[var(--text-primary)]">Windows</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Установщик NSIS и portable (.exe, x64)
              </p>
              <div className="mt-auto pt-6 space-y-2">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={release?.windowsSetup?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] text-[13.5px] font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  <DownloadSimple size={15} weight="bold" aria-hidden="true" />
                  <span>
                    {release?.windowsSetup
                      ? `Установщик · ${release.windowsSetup.sizeLabel}`
                      : loadingRelease
                        ? 'Поиск сборки...'
                        : 'Скачать .exe'}
                  </span>
                </motion.a>
                {release?.windowsPortable && (
                  <a
                    href={release.windowsPortable.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover-surface flex h-9 w-full items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[12.5px] font-medium text-[var(--text-primary)]"
                  >
                    Portable · {release.windowsPortable.sizeLabel}
                  </a>
                )}
              </div>
            </motion.article>

            {/* Linux */}
            <motion.article
              whileHover={{ y: -4 }}
              transition={SPRING_LIQUID}
              className={`surface-card flex flex-col rounded-[26px] p-6 ${
                detectedOs === 'linux' ? 'ring-1 ring-[var(--accent)]/50' : ''
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F59E0B]/14 text-[#F59E0B]">
                <LinuxLogo size={24} weight="fill" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[18px] font-semibold text-[var(--text-primary)]">Linux</h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                AppImage для любых дистрибутивов и .deb
              </p>
              <div className="mt-auto pt-6 space-y-2">
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={release?.linuxAppImage?.url ?? releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] text-[13.5px] font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  <DownloadSimple size={15} weight="bold" aria-hidden="true" />
                  <span>
                    {release?.linuxAppImage
                      ? `AppImage · ${release.linuxAppImage.sizeLabel}`
                      : loadingRelease
                        ? 'Поиск сборки...'
                        : 'AppImage / .deb'}
                  </span>
                </motion.a>
                {release?.linuxDeb && (
                  <a
                    href={release.linuxDeb.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover-surface flex h-9 w-full items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[12.5px] font-medium text-[var(--text-primary)]"
                  >
                    Debian / Ubuntu (.deb) · {release.linuxDeb.sizeLabel}
                  </a>
                )}
              </div>
            </motion.article>

            {/* Web / PWA */}
            <motion.article
              whileHover={{ y: -4 }}
              transition={SPRING_LIQUID}
              className="surface-card flex flex-col rounded-[26px] p-6"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#9B98FF]/14 text-[#9B98FF]">
                <Globe size={24} weight="fill" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[18px] font-semibold text-[var(--text-primary)]">
                Веб / PWA
              </h3>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Без установки, прямо в браузере или на экран «Домой»
              </p>
              <div className="mt-auto pt-6">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onOpenFullApp}
                  className="hover-surface flex h-10 w-full items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[13.5px] font-medium text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]"
                >
                  Открыть веб-версию
                </motion.button>
              </div>
            </motion.article>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-8 text-[13px] text-[var(--text-tertiary)] sm:px-6">
          <span>Cadence {versionLabel} · Открытый исходный код, локальное хранение</span>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <GithubLogo size={15} aria-hidden="true" />
            <span>blinoed-UWU/cadence-habits</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
