import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AndroidLogo,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowSquareOut,
  ArrowUp,
  ArrowUpRight,
  CaretDown,
  CaretUp,
  Check,
  CloudArrowDown,
  CloudRain,
  Desktop,
  DeviceMobile,
  DownloadSimple,
  Fire,
  GithubLogo,
  Globe,
  LinuxLogo,
  Minus,
  Pause,
  Planet,
  Play,
  Plus,
  ShieldCheck,
  Snowflake,
  Sparkle,
  SpeakerSlash,
  TrendUp,
  WaveSine,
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
import { setAmbientMode, stopAmbient, type AmbientMode } from '../lib/ambient';
import { ShowcaseCanvas } from './ShowcaseCanvas';

interface ShowcaseViewProps {
  onOpenFullApp: () => void;
}

interface SlideMeta {
  id: string;
  label: string;
  shortTitle: string;
  accent: string;
}

const SLIDES: SlideMeta[] = [
  { id: 'hero', label: 'Обзор', shortTitle: 'Cadence v4', accent: '#6366F1' },
  { id: 'sandbox', label: 'Демо', shortTitle: 'Интерактивное демо', accent: '#30D158' },
  { id: 'focus', label: 'Фокус', shortTitle: 'Таймер и эмбиент', accent: '#8B5CF6' },
  { id: 'analytics', label: 'Прогресс', shortTitle: 'Тепловая карта и ранги', accent: '#22D3EE' },
  { id: 'features', label: 'Фичи', shortTitle: 'Архитектура v4', accent: '#A855F7' },
  { id: 'download', label: 'Скачать', shortTitle: 'Загрузка релизов', accent: '#0A84FF' },
];

const ORBIT_STATES = [
  { x: '0vw', y: '2vh', scale: 1.05, rot: 0, opacity: 0.62 },
  { x: '32vw', y: '-14vh', scale: 0.72, rot: 72, opacity: 0.45 },
  { x: '-30vw', y: '10vh', scale: 0.85, rot: 148, opacity: 0.5 },
  { x: '26vw', y: '16vh', scale: 0.68, rot: 224, opacity: 0.44 },
  { x: '0vw', y: '-26vh', scale: 1.18, rot: 292, opacity: 0.36 },
  { x: '0vw', y: '0vh', scale: 1.28, rot: 360, opacity: 0.42 },
];

interface DemoHabit {
  id: string;
  name: string;
  color: string;
  kind: 'boolean' | 'counter' | 'quit';
  target: number;
  unit: string;
}

const SANDBOX_HABITS: DemoHabit[] = [
  { id: 'd1', name: 'Зарядка 15 мин', color: '#30D158', kind: 'boolean', target: 1, unit: '' },
  { id: 'd2', name: 'Вода', color: '#0A84FF', kind: 'counter', target: 8, unit: 'стак.' },
  { id: 'd3', name: 'Чтение', color: '#F59E0B', kind: 'counter', target: 30, unit: 'мин' },
  { id: 'd4', name: 'Без сахара', color: '#22D3EE', kind: 'quit', target: 1, unit: '' },
];

const FOCUS_PRESETS = [5, 15, 25];

const AMBIENT_SHOWCASE: { id: AmbientMode; label: string; Icon: typeof CloudRain }[] = [
  { id: 'off', label: 'Тишина', Icon: SpeakerSlash },
  { id: 'rain', label: 'Дождь', Icon: CloudRain },
  { id: 'white', label: 'Шум', Icon: WaveSine },
  { id: 'drone', label: 'Космос', Icon: Planet },
];

// Deterministic 10x7 preview heatmap for Slide 3 showcase
const SAMPLE_HEAT_LEVELS: number[][] = [
  [1, 2, 0, 3, 2, 4, 2],
  [2, 3, 3, 1, 4, 3, 1],
  [3, 4, 2, 4, 4, 2, 3],
  [1, 2, 4, 3, 3, 4, 2],
  [4, 4, 3, 4, 4, 3, 4],
  [2, 3, 4, 2, 4, 4, 3],
  [4, 3, 4, 4, 3, 4, 4],
  [3, 4, 4, 3, 4, 2, 4],
  [4, 4, 3, 4, 4, 4, 3],
  [4, 3, 4, 4, 4, 4, 4],
];

const SAMPLE_HEAT_COLORS = [
  'rgba(255,255,255,0.06)',
  'rgba(34,211,238,0.24)',
  'rgba(34,211,238,0.45)',
  'rgba(16,185,129,0.68)',
  '#30D158',
];

const BENTO_FEATURES = [
  {
    Icon: ShieldCheck,
    color: '#22D3EE',
    title: 'Режим отказа',
    text: 'Отслеживайте чистые дни без сахара, кофеина или думскроллинга со щитом серии.',
  },
  {
    Icon: Play,
    color: '#30D158',
    title: 'Фокус-цепочка',
    text: 'Проходите незакрытые привычки дня шаг за шагом с быстрым стартом на 2 минуты.',
  },
  {
    Icon: CloudArrowDown,
    color: '#0A84FF',
    title: 'Авто-обновления',
    text: 'Android, Windows и Linux проверяют GitHub Releases и обновляются в одну кнопку.',
  },
  {
    Icon: Snowflake,
    color: '#64D2FF',
    title: 'Заморозка серий',
    text: 'Один страховочный день в неделю спасает серию, если график внезапно сбился.',
  },
  {
    Icon: Planet,
    color: '#A855F7',
    title: 'Звуки фокуса',
    text: 'Встроенный Web Audio генератор: дождь, шум и космос прямо в браузере без файлов.',
  },
  {
    Icon: Sparkle,
    color: '#F59E0B',
    title: 'Ранги и итоги',
    text: 'XP за реальные отметки и фокус-минуты, уровень ритма и сравнение недель.',
  },
];

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ShowcaseView({ onOpenFullApp }: ShowcaseViewProps) {
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState<'down' | 'up'>('down');
  const [release, setRelease] = useState<LatestReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Slide 1: Interactive sandbox state
  const [viewMode, setViewMode] = useState<'desktop' | 'phone'>('desktop');
  const [demoValues, setDemoValues] = useState<Record<string, number>>({
    d1: 1,
    d2: 5,
    d3: 15,
    d4: 0,
  });
  const [xpPopId, setXpPopId] = useState(0);
  const [xpPopHabit, setXpPopHabit] = useState<string | null>(null);

  // Slide 2: Live mini Focus timer + procedural Web Audio ambient
  const [miniPreset, setMiniPreset] = useState(25);
  const [miniSec, setMiniSec] = useState(25 * 60);
  const [miniRunning, setMiniRunning] = useState(false);
  const [ambient, setAmbient] = useState<AmbientMode>('off');

  // Slide 3: Interactive heatmap hover state
  const [heatHover, setHeatHover] = useState<{ week: number; day: number; level: number } | null>(
    null
  );

  const lockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const os = useMemo(() => detectPlatform(), []);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const controller = new AbortController();
    fetchLatestRelease(controller.signal)
      .then((info) => setRelease(info))
      .finally(() => setLoading(false));
    return () => {
      controller.abort();
      stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (!miniRunning) return;
    const id = window.setInterval(() => {
      setMiniSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setMiniRunning(false);
          stopAmbient();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [miniRunning]);

  const goToSlide = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
      if (clamped === slide) return;
      setDirection(clamped > slide ? 'down' : 'up');
      setSlide(clamped);
    },
    [slide]
  );

  const stepSlide = useCallback(
    (delta: number) => {
      const now = Date.now();
      if (now < lockRef.current) return;
      const next = Math.max(0, Math.min(SLIDES.length - 1, slide + delta));
      if (next === slide) return;
      lockRef.current = now + 620;
      setDirection(delta > 0 ? 'down' : 'up');
      setSlide(next);
    },
    [slide]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        stepSlide(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        stepSlide(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(SLIDES.length - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepSlide, goToSlide]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 18) return;
    stepSlide(e.deltaY > 0 ? 1 : -1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const diff = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(diff) < 42) return;
    stepSlide(diff > 0 ? 1 : -1);
  };

  const triggerXpPop = (habitId: string) => {
    setXpPopHabit(habitId);
    setXpPopId((v) => v + 1);
  };

  const toggleDemo = (h: DemoHabit) => {
    setDemoValues((prev) => {
      const cur = prev[h.id] ?? 0;
      const completing = cur < h.target;
      if (completing) triggerXpPop(h.id);
      return { ...prev, [h.id]: completing ? h.target : 0 };
    });
  };

  const stepDemo = (h: DemoHabit, delta: number) => {
    setDemoValues((prev) => {
      const cur = prev[h.id] ?? 0;
      const next = Math.max(0, Math.min(h.target * 2, cur + delta));
      if (cur < h.target && next >= h.target) triggerXpPop(h.id);
      return { ...prev, [h.id]: next };
    });
  };

  const handleAmbientPick = (mode: AmbientMode) => {
    setAmbient(mode);
    setAmbientMode(mode);
  };

  const handleMiniPreset = (min: number) => {
    setMiniRunning(false);
    setMiniPreset(min);
    setMiniSec(min * 60);
  };

  const handleMiniToggle = () => {
    if (miniSec === 0) setMiniSec(miniPreset * 60);
    setMiniRunning((prev) => {
      const next = !prev;
      if (next && ambient !== 'off') setAmbientMode(ambient);
      return next;
    });
  };

  const handleMiniReset = () => {
    setMiniRunning(false);
    setMiniSec(miniPreset * 60);
  };

  const version = release?.tagName ?? `v${APP_VERSION}`;
  const releasesUrl = release?.htmlUrl ?? RELEASES_PAGE_URL;
  const activeMeta = SLIDES[slide];
  const orbit = ORBIT_STATES[slide];
  const slideAnimClass =
    direction === 'down' ? 'showcase-slide-enter-down' : 'showcase-slide-enter-up';

  const primaryCta =
    os === 'android'
      ? {
          label: 'Скачать APK',
          href: release?.androidApk?.url ?? undefined,
          targetSlide: release?.androidApk ? undefined : 5,
        }
      : os === 'windows'
        ? {
            label: 'Скачать для Windows',
            href: release?.windowsSetup?.url ?? undefined,
            targetSlide: release?.windowsSetup ? undefined : 5,
          }
        : os === 'linux'
          ? {
              label: 'Скачать для Linux',
              href: release?.linuxAppImage?.url ?? undefined,
              targetSlide: release?.linuxAppImage ? undefined : 5,
            }
          : { label: 'Скачать Cadence', href: undefined, targetSlide: 5 };

  // Sandbox progress math
  const doneCount = SANDBOX_HABITS.filter((h) => (demoValues[h.id] ?? 0) >= h.target).length;
  const totalRatio =
    SANDBOX_HABITS.reduce(
      (acc, h) => acc + Math.min(1, (demoValues[h.id] ?? 0) / h.target),
      0
    ) / SANDBOX_HABITS.length;
  const pct = Math.round(totalRatio * 100);
  const ringSize = 44;
  const ringR = 19;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - totalRatio);

  // Mini timer ring math
  const miniTotal = miniPreset * 60;
  const miniProgress = Math.max(0, Math.min(1, 1 - miniSec / miniTotal));
  const miniRingSize = 152;
  const miniR = 66;
  const miniC = 2 * Math.PI * miniR;
  const miniOffset = miniC * (1 - miniProgress);

  const prevMeta = slide > 0 ? SLIDES[slide - 1] : null;
  const nextMeta = slide < SLIDES.length - 1 ? SLIDES[slide + 1] : null;

  return (
    <div
      className="relative h-dvh w-full overflow-hidden bg-[#050508] text-[#FAFAFA] select-none"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dynamic Cosmic Aurora Canvas Background */}
      <ShowcaseCanvas activeSlide={slide} />

      {/* Subtle Masked Hairline Cyber Grid */}
      <div className="showcase-grid-bg pointer-events-none fixed inset-0 z-[1]" aria-hidden="true" />

      {/* Persistent Morphing Orbital Cadence Core (Spatial Continuity Across Slides) */}
      <div
        aria-hidden="true"
        className="showcase-orbit pointer-events-none fixed inset-0 z-[2] flex items-center justify-center"
        style={{
          opacity: orbit.opacity,
          transform: `translate3d(${orbit.x}, ${orbit.y}, 0) scale(${orbit.scale}) rotate(${orbit.rot}deg)`,
        }}
      >
        <div className="relative h-[min(78vw,560px)] w-[min(78vw,560px)]">
          <svg
            viewBox="0 0 400 400"
            className="showcase-orbit-spin-slow h-full w-full"
            fill="none"
          >
            <circle
              cx="200"
              cy="200"
              r="182"
              stroke={activeMeta.accent}
              strokeOpacity="0.22"
              strokeWidth="1"
              strokeDasharray="6 10"
            />
            <circle
              cx="200"
              cy="200"
              r="148"
              stroke={activeMeta.accent}
              strokeOpacity="0.45"
              strokeWidth="1.4"
              strokeDasharray="190 740"
              strokeLinecap="round"
            />
            <circle cx="200" cy="52" r="3.5" fill={activeMeta.accent} />
          </svg>
          <svg
            viewBox="0 0 400 400"
            className="showcase-orbit-spin-rev absolute inset-0 h-full w-full"
            fill="none"
          >
            <circle
              cx="200"
              cy="200"
              r="112"
              stroke="#FFFFFF"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
            <circle
              cx="200"
              cy="200"
              r="112"
              stroke={activeMeta.accent}
              strokeOpacity="0.32"
              strokeWidth="1.2"
              strokeDasharray="90 610"
              strokeLinecap="round"
            />
            <circle cx="312" cy="200" r="2.6" fill="#FFFFFF" fillOpacity="0.65" />
          </svg>
        </div>
      </div>

      {/* Fixed Top Navigation */}
      <header className="safe-top fixed inset-x-0 top-0 z-30">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => goToSlide(0)}
            className="pressable flex items-center gap-2.5"
          >
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <circle cx="14" cy="14" r="11" stroke="rgba(255,255,255,0.16)" strokeWidth="2.8" />
              <circle
                cx="14"
                cy="14"
                r="11"
                stroke={activeMeta.accent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="52 18"
                transform="rotate(-90 14 14)"
                style={{ transition: 'stroke 420ms ease' }}
              />
              <circle
                cx="14"
                cy="14"
                r="6"
                stroke="#30D158"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="28 10"
                transform="rotate(-90 14 14)"
              />
            </svg>
            <span className="text-[15.5px] font-semibold tracking-[-0.025em]">Cadence</span>
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-medium tracking-wide text-white/60 sm:inline">
              {version}
            </span>
          </button>

          <nav
            aria-label="Слайды"
            className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-[#0B0C12]/80 p-1 lg:flex"
          >
            {SLIDES.map((s, idx) => {
              const active = idx === slide;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`pressable rounded-full px-3 py-1 text-[12px] font-medium ${
                    active ? 'bg-white text-[#050508]' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenFullApp}
            className="pressable flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-semibold whitespace-nowrap text-[#050508] hover:bg-white/90"
          >
            <span>Открыть трекер</span>
            <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Top Subtle Previous-Slide Edge Peek */}
      {prevMeta && (
        <button
          type="button"
          onClick={() => stepSlide(-1)}
          className="fixed top-[58px] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1 text-[11px] font-medium tracking-wide text-white/40 transition-colors hover:border-white/20 hover:text-white/75 sm:flex"
        >
          <ArrowUp size={10} weight="bold" />
          <span className="tabular-nums">0{slide}</span>
          <span>·</span>
          <span>{prevMeta.shortTitle}</span>
        </button>
      )}

      {/* Right-Edge Vertical Slide Rail (Desktop/Tablet) */}
      <aside
        aria-label="Навигация по слайдам"
        className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center gap-2.5 sm:flex lg:right-6"
      >
        <span className="tabular-nums text-[10.5px] font-medium tracking-widest text-white/45">
          0{slide + 1}/0{SLIDES.length}
        </span>

        <button
          type="button"
          onClick={() => stepSlide(-1)}
          disabled={slide === 0}
          aria-label="Предыдущий слайд"
          className="pressable flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#0B0C12]/80 text-white/70 disabled:opacity-25"
        >
          <CaretUp size={13} weight="bold" />
        </button>

        <div className="flex flex-col items-center gap-1.5 py-1">
          {SLIDES.map((s, idx) => {
            const active = idx === slide;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Слайд ${idx + 1}: ${s.label}`}
                aria-current={active ? 'step' : undefined}
                onClick={() => goToSlide(idx)}
                className="group flex h-5 w-5 items-center justify-center"
              >
                <span
                  className="block rounded-full transition-all duration-300"
                  style={{
                    width: active ? 4 : 3,
                    height: active ? 18 : 6,
                    backgroundColor: active ? s.accent : 'rgba(255,255,255,0.22)',
                    boxShadow: active ? `0 0 12px ${s.accent}` : 'none',
                  }}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepSlide(1)}
          disabled={slide === SLIDES.length - 1}
          aria-label="Следующий слайд"
          className="pressable flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#0B0C12]/80 text-white/70 disabled:opacity-25"
        >
          <CaretDown size={13} weight="bold" />
        </button>
      </aside>

      {/* Main Full-Viewport Slide Stage */}
      <main className="relative z-10 flex h-dvh w-full items-center justify-center px-4 pt-16 pb-16 sm:px-14 sm:pt-20 sm:pb-16">
        <div
          key={slide}
          className={`${slideAnimClass} flex max-h-full w-full max-w-[1040px] flex-col items-center justify-center`}
        >
          {/* ================= SLIDE 0: HERO ================= */}
          {slide === 0 && (
            <section className="flex w-full flex-col items-center text-center">
              <div className="showcase-stagger-1 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1 text-[11.5px] font-medium tracking-wide text-white/80">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: '#38BDF8', boxShadow: '0 0 10px #38BDF8' }}
                />
                <span>{version} · Android, Windows, Linux и Web</span>
              </div>

              <h1
                className="showcase-stagger-2 mt-5 max-w-[820px] font-semibold leading-[1.03] tracking-[-0.042em]"
                style={{ fontSize: 'clamp(2.25rem, 6.2vw, 4.75rem)' }}
              >
                Ритм, который
                <br />
                <span className="showcase-text-gradient">хочется держать</span>
              </h1>

              <p
                className="showcase-stagger-3 mt-4 max-w-[540px] leading-relaxed text-white/62"
                style={{ fontSize: 'clamp(0.92rem, 1.5vw, 1.1rem)' }}
              >
                Трекер привычек с характером витрины и скоростью нативного движка. Тёмный OLED,
                фокус-таймер со звуками космоса, режим отказа и обновления в одну кнопку.
              </p>

              <div className="showcase-stagger-4 mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {primaryCta.href ? (
                  <a
                    href={primaryCta.href}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable flex h-11 items-center gap-2 rounded-full bg-[#0A84FF] px-6 text-[14px] font-semibold text-white hover:bg-[#2997FF] sm:h-12 sm:text-[15px]"
                    style={{ boxShadow: '0 10px 34px -10px rgba(10, 132, 255, 0.7)' }}
                  >
                    <DownloadSimple size={17} weight="bold" aria-hidden="true" />
                    <span>{primaryCta.label}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToSlide(primaryCta.targetSlide ?? 5)}
                    className="pressable flex h-11 items-center gap-2 rounded-full bg-[#0A84FF] px-6 text-[14px] font-semibold text-white hover:bg-[#2997FF] sm:h-12 sm:text-[15px]"
                    style={{ boxShadow: '0 10px 34px -10px rgba(10, 132, 255, 0.7)' }}
                  >
                    <DownloadSimple size={17} weight="bold" aria-hidden="true" />
                    <span>{primaryCta.label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenFullApp}
                  className="pressable showcase-card showcase-card-hover flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-medium text-white sm:h-12 sm:px-6 sm:text-[15px]"
                >
                  <span>Открыть веб-версию</span>
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(1)}
                  className="pressable flex h-11 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium text-white/65 hover:text-white"
                >
                  <span>Смотреть демо</span>
                  <ArrowDown size={14} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <div className="showcase-stagger-4 mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-white/45">
                <span className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-[#30D158]" />
                  120 FPS без мыла
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-[#38BDF8]" />
                  Локально, без серверов
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-[#818CF8]" />
                  Чистый старт с нуля
                </span>
              </div>
            </section>
          )}

          {/* ================= SLIDE 1: INTERACTIVE SANDBOX ================= */}
          {slide === 1 && (
            <section className="w-full max-w-[860px]">
              <div className="showcase-stagger-1 mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#30D158] uppercase">
                    02 · Интерактивное демо
                  </p>
                  <h2
                    className="mt-1 font-semibold leading-tight tracking-[-0.03em]"
                    style={{ fontSize: 'clamp(1.65rem, 3.6vw, 2.5rem)' }}
                  >
                    Потапай прямо сейчас
                  </h2>
                </div>

                <div className="inline-flex rounded-full border border-white/10 bg-[#0B0C12]/90 p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('desktop')}
                    className={`pressable flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${
                      viewMode === 'desktop' ? 'bg-white text-[#050508]' : 'text-white/60'
                    }`}
                  >
                    <Desktop size={13} />
                    ПК
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('phone')}
                    className={`pressable flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${
                      viewMode === 'phone' ? 'bg-white text-[#050508]' : 'text-white/60'
                    }`}
                  >
                    <DeviceMobile size={13} />
                    Телефон
                  </button>
                </div>
              </div>

              <div className="showcase-stagger-2 flex justify-center">
                <div
                  className={`showcase-card w-full overflow-hidden transition-[max-width,border-radius] duration-300 ${
                    viewMode === 'phone' ? 'max-w-[350px] rounded-[28px]' : 'max-w-[860px] rounded-2xl'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#090A0F] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
                        <circle
                          cx={ringSize / 2}
                          cy={ringSize / 2}
                          r={ringR}
                          fill="none"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth={4}
                        />
                        <circle
                          cx={ringSize / 2}
                          cy={ringSize / 2}
                          r={ringR}
                          fill="none"
                          stroke={pct >= 100 ? '#30D158' : '#38BDF8'}
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeDasharray={ringC}
                          strokeDashoffset={ringOffset}
                          transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                          className="ring-progress"
                        />
                      </svg>
                      <div>
                        <p className="text-[14.5px] font-semibold">Сегодня</p>
                        <p className="tabular-nums text-[12px] text-white/55">
                          {doneCount} из {SANDBOX_HABITS.length} · {pct}%
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#30D158]/30 bg-[#30D158]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#4CE073]">
                      Песочница
                    </span>
                  </div>

                  <div
                    className={`grid gap-2.5 p-3.5 sm:p-4 ${
                      viewMode === 'phone' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {SANDBOX_HABITS.map((h) => {
                      const val = demoValues[h.id] ?? 0;
                      const done = val >= h.target;
                      const step = h.target >= 20 ? 5 : 1;
                      const showXp = xpPopHabit === h.id && xpPopId > 0;
                      return (
                        <div
                          key={h.id}
                          className={`relative flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors sm:py-3 ${
                            done
                              ? 'border-white/[0.06] bg-white/[0.025] opacity-80'
                              : 'border-white/[0.09] bg-white/[0.04]'
                          }`}
                        >
                          {showXp && (
                            <span
                              key={xpPopId}
                              className="showcase-xp-float pointer-events-none absolute -top-2 left-1/2 z-10 rounded-full bg-[#30D158] px-2.5 py-0.5 text-[11px] font-bold text-[#050508]"
                            >
                              +15 XP
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleDemo(h)}
                            aria-pressed={done}
                            aria-label={h.name}
                            className="check-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10"
                            style={{
                              backgroundColor: done ? h.color : 'transparent',
                              border: `2px solid ${done ? h.color : 'rgba(255,255,255,0.2)'}`,
                            }}
                          >
                            {done ? (
                              h.kind === 'quit' ? (
                                <ShieldCheck
                                  size={18}
                                  weight="fill"
                                  className="check-bounce text-[#050508]"
                                />
                              ) : (
                                <Check
                                  size={16}
                                  weight="bold"
                                  className="check-bounce text-[#050508]"
                                />
                              )
                            ) : h.kind === 'quit' ? (
                              <ShieldCheck size={17} weight="duotone" style={{ color: h.color }} />
                            ) : null}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-[14px] font-medium ${
                                done ? 'text-white/50 line-through' : 'text-white'
                              }`}
                            >
                              {h.name}
                            </p>
                            <p className="tabular-nums text-[11.5px] text-white/50">
                              {h.kind === 'counter'
                                ? `${val} / ${h.target} ${h.unit}`
                                : h.kind === 'quit'
                                  ? done
                                    ? 'Чистый день'
                                    : 'Отказ · нажмите'
                                  : done
                                    ? 'Выполнено'
                                    : 'Нажмите, чтобы отметить'}
                            </p>
                          </div>

                          {h.kind === 'counter' && (
                            <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-0.5">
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
                                className="pressable flex h-7 w-7 items-center justify-center rounded-full bg-white/12"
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

              <p className="showcase-stagger-3 mt-3.5 text-center text-[12px] text-white/45">
                Ваш личный трекер откроется абсолютно пустым — вы сами выбираете привычки.
              </p>
            </section>
          )}

          {/* ================= SLIDE 2: FOCUS & AMBIENT ================= */}
          {slide === 2 && (
            <section className="grid w-full max-w-[920px] items-center gap-4 md:grid-cols-[1.15fr_0.85fr] md:gap-6">
              <div className="showcase-card showcase-stagger-1 flex flex-col items-center rounded-2xl p-5 sm:p-7">
                <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
                  {FOCUS_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleMiniPreset(m)}
                      className={`pressable tabular-nums rounded-full px-3 py-1 text-[12px] font-medium ${
                        miniPreset === m ? 'bg-[#8B5CF6] text-white' : 'text-white/60'
                      }`}
                    >
                      {m} мин
                    </button>
                  ))}
                </div>

                <div
                  className="relative my-5 flex items-center justify-center"
                  style={{ width: miniRingSize, height: miniRingSize }}
                >
                  <svg
                    width={miniRingSize}
                    height={miniRingSize}
                    viewBox={`0 0 ${miniRingSize} ${miniRingSize}`}
                  >
                    <circle
                      cx={miniRingSize / 2}
                      cy={miniRingSize / 2}
                      r={miniR}
                      fill="none"
                      stroke="rgba(255,255,255,0.09)"
                      strokeWidth={7}
                    />
                    <circle
                      cx={miniRingSize / 2}
                      cy={miniRingSize / 2}
                      r={miniR}
                      fill="none"
                      stroke="#A78BFA"
                      strokeWidth={7}
                      strokeLinecap="round"
                      strokeDasharray={miniC}
                      strokeDashoffset={miniOffset}
                      transform={`rotate(-90 ${miniRingSize / 2} ${miniRingSize / 2})`}
                      className="ring-progress"
                    />
                  </svg>
                  <span className="tabular-nums absolute text-[34px] font-semibold tracking-[-0.04em]">
                    {formatClock(miniSec)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleMiniReset}
                    aria-label="Сбросить таймер"
                    className="pressable flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70"
                  >
                    <ArrowCounterClockwise size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleMiniToggle}
                    className="pressable flex h-10 min-w-[132px] items-center justify-center gap-1.5 rounded-full bg-[#8B5CF6] px-5 text-[13.5px] font-semibold text-white hover:bg-[#9D75FA]"
                    style={{ boxShadow: '0 10px 28px -10px rgba(139, 92, 246, 0.7)' }}
                  >
                    {miniRunning ? (
                      <>
                        <Pause size={15} weight="fill" />
                        Пауза
                      </>
                    ) : (
                      <>
                        <Play size={15} weight="fill" />
                        Старт
                      </>
                    )}
                  </button>
                </div>

                {/* Live Procedural Web Audio Ambient Pills */}
                <div className="mt-5 flex flex-wrap justify-center gap-1.5 border-t border-white/[0.07] pt-4">
                  {AMBIENT_SHOWCASE.map(({ id, label, Icon }) => {
                    const active = ambient === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleAmbientPick(id)}
                        className={`pressable flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${
                          active
                            ? 'bg-white text-[#050508]'
                            : 'border border-white/10 bg-white/[0.04] text-white/70 hover:text-white'
                        }`}
                      >
                        <Icon size={13} weight={active ? 'fill' : 'regular'} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 text-left">
                <p className="showcase-stagger-1 text-[11px] font-semibold tracking-[0.14em] text-[#A78BFA] uppercase">
                  03 · Фокус и атмосфера
                </p>
                <h2
                  className="showcase-stagger-2 font-semibold leading-[1.08] tracking-[-0.03em]"
                  style={{ fontSize: 'clamp(1.65rem, 3.6vw, 2.55rem)' }}
                >
                  Глубокий фокус со звуком космоса
                </h2>
                <p className="showcase-stagger-3 text-[14px] leading-relaxed text-white/62 sm:text-[15px]">
                  Процедурный Web Audio генератор работает прямо в браузере и на телефоне: ноль
                  скачиваемых MP3, плавный fade-in/out и автозачёт минут в нужную привычку.
                </p>

                <div className="showcase-card showcase-stagger-4 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                    <Play size={14} weight="fill" className="text-[#30D158]" />
                    Фокус-цепочка в v4.0
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-white/58">
                    Одна кнопка запускает все незакрытые привычки дня по очереди — с таймером на 2
                    минуты для лёгкого входа.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 3: ANALYTICS & RANKS ================= */}
          {slide === 3 && (
            <section className="w-full max-w-[920px]">
              <div className="showcase-stagger-1 mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#22D3EE] uppercase">
                    04 · Прогресс и ранги
                  </p>
                  <h2
                    className="mt-1 font-semibold leading-tight tracking-[-0.03em]"
                    style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.45rem)' }}
                  >
                    Видно каждый шаг вперёд
                  </h2>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-white/50">
                  Пример — ваши данные будут реальными
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
                {/* Glowing Heatmap Preview */}
                <div className="showcase-card showcase-stagger-2 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14.5px] font-semibold">Активность за 10 недель</h3>
                    <span className="tabular-nums text-[11.5px] text-[#22D3EE]">
                      {heatHover
                        ? `Нед. ${heatHover.week + 1}, дн. ${heatHover.day + 1} · ур. ${heatHover.level}/4`
                        : 'Наведите на клетку'}
                    </span>
                  </div>

                  <div className="mt-4 overflow-x-auto pb-1">
                    <div className="inline-flex gap-1.5 sm:gap-2">
                      {SAMPLE_HEAT_LEVELS.map((col, wi) => (
                        <div key={wi} className="grid grid-rows-7 gap-1.5 sm:gap-2">
                          {col.map((lvl, di) => (
                            <button
                              key={`${wi}-${di}`}
                              type="button"
                              onMouseEnter={() => setHeatHover({ week: wi, day: di, level: lvl })}
                              onFocus={() => setHeatHover({ week: wi, day: di, level: lvl })}
                              onMouseLeave={() => setHeatHover(null)}
                              aria-label={`Неделя ${wi + 1}, день ${di + 1}`}
                              className="h-5 w-5 rounded-[5px] transition-transform duration-150 hover:scale-110 sm:h-6 sm:w-6"
                              style={{
                                backgroundColor: SAMPLE_HEAT_COLORS[lvl],
                                boxShadow: lvl === 4 ? '0 0 10px rgba(48,209,88,0.45)' : 'none',
                              }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Rank & Weekly Delta Stack */}
                <div className="showcase-stagger-3 flex flex-col gap-3">
                  <div className="showcase-card rounded-2xl p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11.5px] text-white/50">Уровень ритма</p>
                        <h3 className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em]">
                          Ур. 4 · Поток
                        </h3>
                      </div>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#22D3EE]">
                        <Sparkle size={20} weight="fill" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between text-[12px]">
                        <span className="tabular-nums font-semibold">1 120 XP</span>
                        <span className="tabular-nums text-white/50">До Мастера: 380 XP</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: '66%',
                            background: 'linear-gradient(90deg, #22D3EE 0%, #30D158 100%)',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="showcase-card flex items-center justify-between rounded-2xl p-4 sm:p-5">
                    <div>
                      <p className="text-[11.5px] text-white/50">Итоги недели</p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="tabular-nums text-[28px] font-semibold tracking-[-0.03em]">
                          88%
                        </span>
                        <span className="tabular-nums inline-flex items-center gap-0.5 rounded-full bg-[#30D158]/15 px-2 py-0.5 text-[11.5px] font-semibold text-[#4CE073]">
                          <TrendUp size={11} weight="bold" />
                          +18%
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-white/50">К прошлой неделе · 145 мин фокуса</p>
                    </div>
                    <Fire size={28} weight="fill" className="shrink-0 text-[#F59E0B]" />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 4: BENTO FEATURES ================= */}
          {slide === 4 && (
            <section className="w-full max-w-[960px]">
              <div className="showcase-stagger-1 mb-4 text-center sm:mb-6">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C084FC] uppercase">
                  05 · Архитектура v4.0
                </p>
                <h2
                  className="mt-1 font-semibold leading-tight tracking-[-0.03em]"
                  style={{ fontSize: 'clamp(1.6rem, 3.6vw, 2.55rem)' }}
                >
                  Создан без лишнего шума
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3">
                {BENTO_FEATURES.map((feat, idx) => {
                  const Icon = feat.Icon;
                  return (
                    <article
                      key={feat.title}
                      className={`showcase-card showcase-card-hover showcase-stagger-${Math.min(
                        4,
                        (idx % 4) + 1
                      )} rounded-2xl p-3.5 sm:p-5`}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl sm:h-10 sm:w-10"
                        style={{
                          backgroundColor: `${feat.color}1F`,
                          color: feat.color,
                        }}
                      >
                        <Icon size={18} weight="fill" aria-hidden="true" />
                      </span>
                      <h3 className="mt-2.5 text-[13.5px] font-semibold sm:mt-3.5 sm:text-[15.5px]">
                        {feat.title}
                      </h3>
                      <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-white/55 sm:text-[13px] sm:leading-relaxed">
                        {feat.text}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* ================= SLIDE 5: DOWNLOAD v4.0.0 ================= */}
          {slide === 5 && (
            <section className="w-full max-w-[980px]">
              <div className="showcase-stagger-1 mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-6">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#38BDF8] uppercase">
                    06 · Релиз {version}
                  </p>
                  <h2
                    className="mt-1 font-semibold leading-tight tracking-[-0.03em]"
                    style={{ fontSize: 'clamp(1.65rem, 3.8vw, 2.65rem)' }}
                  >
                    Забери Cadence на устройство
                  </h2>
                </div>

                <a
                  href={releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-[12.5px] font-medium text-[#38BDF8] hover:underline"
                >
                  Все релизы
                  <ArrowSquareOut size={13} />
                </a>
              </div>

              <div className="showcase-stagger-2 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
                <article
                  className={`showcase-card showcase-card-hover flex flex-col rounded-2xl p-3.5 sm:p-5 ${
                    os === 'android' ? 'showcase-card-active' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <AndroidLogo size={26} weight="fill" className="text-[#30D158]" />
                    {os === 'android' && (
                      <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[9.5px] font-semibold text-[#38BDF8]">
                        Ваша ОС
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-[15px] font-semibold sm:mt-3 sm:text-[17px]">Android</h3>
                  <p className="mt-0.5 text-[11.5px] text-white/55 sm:text-[12.5px]">
                    APK (Android 8+)
                  </p>
                  <div className="mt-auto pt-3.5 sm:pt-5">
                    <a
                      href={release?.androidApk?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pressable flex h-9 w-full items-center justify-center rounded-full bg-[#0A84FF] text-[12px] font-semibold text-white hover:bg-[#2997FF] sm:h-10 sm:text-[13px]"
                    >
                      {release?.androidApk
                        ? `APK · ${release.androidApk.sizeLabel}`
                        : loading
                          ? 'Загрузка...'
                          : 'Скачать APK'}
                    </a>
                  </div>
                </article>

                <article
                  className={`showcase-card showcase-card-hover flex flex-col rounded-2xl p-3.5 sm:p-5 ${
                    os === 'windows' ? 'showcase-card-active' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <WindowsLogo size={26} weight="fill" className="text-[#0A84FF]" />
                    {os === 'windows' && (
                      <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[9.5px] font-semibold text-[#38BDF8]">
                        Ваша ОС
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-[15px] font-semibold sm:mt-3 sm:text-[17px]">Windows</h3>
                  <p className="mt-0.5 text-[11.5px] text-white/55 sm:text-[12.5px]">
                    Setup / Portable (x64)
                  </p>
                  <div className="mt-auto space-y-1.5 pt-3.5 sm:pt-5">
                    <a
                      href={release?.windowsSetup?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pressable flex h-9 w-full items-center justify-center rounded-full bg-[#0A84FF] text-[12px] font-semibold text-white hover:bg-[#2997FF] sm:h-10 sm:text-[13px]"
                    >
                      {release?.windowsSetup
                        ? `Setup · ${release.windowsSetup.sizeLabel}`
                        : loading
                          ? 'Загрузка...'
                          : 'Скачать .exe'}
                    </a>
                    {release?.windowsPortable && (
                      <a
                        href={release.windowsPortable.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable flex h-8 w-full items-center justify-center rounded-full bg-white/[0.06] text-[11px] font-medium text-white/80 hover:bg-white/[0.11] sm:h-9 sm:text-[12px]"
                      >
                        Portable · {release.windowsPortable.sizeLabel}
                      </a>
                    )}
                  </div>
                </article>

                <article
                  className={`showcase-card showcase-card-hover flex flex-col rounded-2xl p-3.5 sm:p-5 ${
                    os === 'linux' ? 'showcase-card-active' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <LinuxLogo size={26} weight="fill" className="text-[#F59E0B]" />
                    {os === 'linux' && (
                      <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[9.5px] font-semibold text-[#38BDF8]">
                        Ваша ОС
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-[15px] font-semibold sm:mt-3 sm:text-[17px]">Linux</h3>
                  <p className="mt-0.5 text-[11.5px] text-white/55 sm:text-[12.5px]">
                    AppImage / .deb (x64)
                  </p>
                  <div className="mt-auto space-y-1.5 pt-3.5 sm:pt-5">
                    <a
                      href={release?.linuxAppImage?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pressable flex h-9 w-full items-center justify-center rounded-full bg-[#0A84FF] text-[12px] font-semibold text-white hover:bg-[#2997FF] sm:h-10 sm:text-[13px]"
                    >
                      {release?.linuxAppImage
                        ? `AppImage · ${release.linuxAppImage.sizeLabel}`
                        : loading
                          ? 'Загрузка...'
                          : 'AppImage'}
                    </a>
                    {release?.linuxDeb && (
                      <a
                        href={release.linuxDeb.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable flex h-8 w-full items-center justify-center rounded-full bg-white/[0.06] text-[11px] font-medium text-white/80 hover:bg-white/[0.11] sm:h-9 sm:text-[12px]"
                      >
                        .deb · {release.linuxDeb.sizeLabel}
                      </a>
                    )}
                  </div>
                </article>

                <article className="showcase-card showcase-card-hover flex flex-col rounded-2xl p-3.5 sm:p-5">
                  <Globe size={26} weight="fill" className="text-[#818CF8]" />
                  <h3 className="mt-2.5 text-[15px] font-semibold sm:mt-3 sm:text-[17px]">
                    Web / PWA
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-white/55 sm:text-[12.5px]">
                    Сразу в браузере
                  </p>
                  <div className="mt-auto pt-3.5 sm:pt-5">
                    <button
                      type="button"
                      onClick={onOpenFullApp}
                      className="pressable flex h-9 w-full items-center justify-center rounded-full bg-white text-[12px] font-semibold text-[#050508] hover:bg-white/90 sm:h-10 sm:text-[13px]"
                    >
                      Запустить
                    </button>
                  </div>
                </article>
              </div>

              <div className="showcase-stagger-3 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5 text-[11.5px] text-white/45 sm:mt-6 sm:text-[12.5px]">
                <span>Cadence {version} · Локально, без рекламы и трекинга</span>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-white/65 hover:text-white"
                >
                  <GithubLogo size={14} />
                  blinoed-UWU/cadence-habits
                </a>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Bottom Edge Peek (Next Slide Preview + Mobile Dots) */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-20">
        <div className="flex flex-col items-center gap-2 pb-3 sm:pb-4">
        {nextMeta && (
          <button
            type="button"
            onClick={() => stepSlide(1)}
            className="pressable flex items-center gap-2.5 rounded-full border border-white/10 bg-[#0B0C12]/80 px-4 py-1.5 text-[11.5px] font-medium text-white/65 hover:border-white/25 hover:text-white"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: nextMeta.accent, boxShadow: `0 0 8px ${nextMeta.accent}` }}
            />
            <span className="tabular-nums text-white/40">0{slide + 2}</span>
            <span>{nextMeta.shortTitle}</span>
            <ArrowDown size={12} weight="bold" />
          </button>
        )}

        {/* Mobile Compact Dots */}
        <div className="flex items-center gap-1.5 sm:hidden" aria-label="Слайды">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Слайд ${idx + 1}`}
              onClick={() => goToSlide(idx)}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: idx === slide ? 18 : 6,
                backgroundColor: idx === slide ? s.accent : 'rgba(255,255,255,0.25)',
              }}
            />
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}
