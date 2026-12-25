import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AndroidLogo,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowSquareOut,
  Check,
  CloudRain,
  Desktop,
  DeviceMobile,
  DownloadSimple,
  GithubLogo,
  Globe,
  LinuxLogo,
  Minus,
  Pause,
  Planet,
  Play,
  Plus,
  ShieldCheck,
  SpeakerSlash,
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
import { BrandMark } from './AppShell';
import { ChronometerDial } from './ChronometerDial';

interface ShowcaseViewProps {
  onOpenFullApp: () => void;
}

interface SlideMeta {
  id: string;
  label: string;
  title: string;
}

const SLIDES: SlideMeta[] = [
  { id: 'hero', label: 'Обзор', title: 'Cadence' },
  { id: 'preview', label: 'Интерфейс', title: 'Интерактивный список' },
  { id: 'focus', label: 'Фокус', title: 'Хронометр и звук' },
  { id: 'progress', label: 'Прогресс', title: 'Матрица активности' },
  { id: 'download', label: 'Скачать', title: 'Загрузка' },
];

interface DemoHabit {
  id: string;
  name: string;
  color: string;
  kind: 'boolean' | 'counter' | 'quit';
  target: number;
  unit: string;
  streak: string;
}

const DEMO_HABITS: DemoHabit[] = [
  { id: 'd1', name: 'Зарядка 15 мин', color: '#5EA87A', kind: 'boolean', target: 1, unit: '', streak: '12 дн.' },
  { id: 'd2', name: 'Вода', color: '#5B8FC9', kind: 'counter', target: 8, unit: 'стак.', streak: '6 дн.' },
  { id: 'd3', name: 'Чтение', color: '#D49A4A', kind: 'counter', target: 30, unit: 'мин', streak: '9 дн.' },
  { id: 'd4', name: 'Без сахара', color: '#4F9E99', kind: 'quit', target: 1, unit: '', streak: '4 дн.' },
];

const DEMO_WEEK = [
  { day: 'Пн', num: 19, ratio: 1 },
  { day: 'Вт', num: 20, ratio: 0.75 },
  { day: 'Ср', num: 21, ratio: 1 },
  { day: 'Чт', num: 22, ratio: 0.5 },
  { day: 'Пт', num: 23, ratio: 1 },
  { day: 'Сб', num: 24, ratio: 0.85 },
  { day: 'Вс', num: 25, ratio: 0 },
];

const FOCUS_PRESETS = [5, 15, 25];

const AMBIENT_LIST: { id: AmbientMode; label: string; Icon: typeof CloudRain }[] = [
  { id: 'off', label: 'Тишина', Icon: SpeakerSlash },
  { id: 'rain', label: 'Дождь', Icon: CloudRain },
  { id: 'white', label: 'Шум', Icon: WaveSine },
  { id: 'drone', label: 'Космос', Icon: Planet },
];

// Deterministic 14x7 matrix for Slide 3 preview
const SAMPLE_HEAT: number[][] = [
  [1, 2, 0, 3, 2, 4, 2],
  [2, 3, 2, 1, 3, 2, 1],
  [3, 4, 2, 4, 3, 2, 3],
  [1, 2, 3, 3, 2, 4, 2],
  [4, 4, 3, 4, 3, 3, 4],
  [2, 3, 4, 2, 4, 3, 3],
  [4, 3, 4, 4, 3, 4, 4],
  [3, 4, 3, 3, 4, 2, 3],
  [4, 3, 4, 4, 3, 4, 4],
  [2, 4, 4, 3, 4, 4, 3],
  [4, 4, 3, 4, 4, 3, 4],
  [3, 3, 4, 4, 4, 4, 3],
  [4, 4, 3, 4, 4, 4, 4],
  [4, 3, 4, 4, 3, 4, 4],
];

const HEAT_FILLS = [
  'rgba(239, 236, 230, 0.08)',
  'rgba(94, 168, 122, 0.24)',
  'rgba(94, 168, 122, 0.45)',
  'rgba(94, 168, 122, 0.72)',
  '#D49A4A',
];

const RULER_TICKS = 48;

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ShowcaseView({ onOpenFullApp }: ShowcaseViewProps) {
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [release, setRelease] = useState<LatestReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Slide 1: Interactive ledger preview state
  const [viewMode, setViewMode] = useState<'desktop' | 'phone'>('desktop');
  const [demoValues, setDemoValues] = useState<Record<string, number>>({
    d1: 1,
    d2: 5,
    d3: 15,
    d4: 0,
  });

  // Slide 2: Live 60-tick chronometer + Web Audio ambient
  const [miniPreset, setMiniPreset] = useState(25);
  const [miniSec, setMiniSec] = useState(25 * 60);
  const [miniRunning, setMiniRunning] = useState(false);
  const [ambient, setAmbient] = useState<AmbientMode>('off');

  // Slide 3: Heatmap hover readout
  const [heatHover, setHeatHover] = useState<{ week: number; day: number; level: number } | null>(
    null
  );

  const lockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const os = useMemo(() => detectPlatform(), []);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#10100F');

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
      setDirection(clamped > slide ? 'next' : 'prev');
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
      lockRef.current = now + 580;
      setDirection(delta > 0 ? 'next' : 'prev');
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
    if (Math.abs(diff) < 44) return;
    stepSlide(diff > 0 ? 1 : -1);
  };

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
      else if (!next) stopAmbient();
      return next;
    });
  };

  const handleMiniReset = () => {
    setMiniRunning(false);
    stopAmbient();
    setMiniSec(miniPreset * 60);
  };

  const version = release?.tagName ?? `v${APP_VERSION}`;
  const releasesUrl = release?.htmlUrl ?? RELEASES_PAGE_URL;
  const slideAnim = direction === 'next' ? 'slide-enter-next' : 'slide-enter-prev';

  const primaryDownload =
    os === 'android'
      ? { label: 'Скачать APK', href: release?.androidApk?.url }
      : os === 'windows'
        ? { label: 'Скачать для Windows', href: release?.windowsSetup?.url }
        : os === 'linux'
          ? { label: 'Скачать для Linux', href: release?.linuxAppImage?.url }
          : { label: 'Скачать Cadence', href: undefined };

  // Sandbox progress
  const doneCount = DEMO_HABITS.filter((h) => (demoValues[h.id] ?? 0) >= h.target).length;
  const totalRatio =
    DEMO_HABITS.reduce((acc, h) => acc + Math.min(1, (demoValues[h.id] ?? 0) / h.target), 0) /
    DEMO_HABITS.length;
  const pct = Math.round(totalRatio * 100);

  // Mini chronometer progress
  const miniProgress = Math.max(0, Math.min(1, 1 - miniSec / (miniPreset * 60)));
  const activeTickIndex = Math.round((slide / (SLIDES.length - 1)) * (RULER_TICKS - 1));
  const nextMeta = slide < SLIDES.length - 1 ? SLIDES[slide + 1] : null;

  return (
    <div
      className="relative h-dvh w-full overflow-hidden bg-[#10100F] text-[#EFECE6]"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Hero Background Studio Photograph (Slide 0 only, seamless obsidian blend) */}
      {slide === 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src="./hero-chronometer.webp"
            alt=""
            className="hero-photo-mask h-full w-full object-cover object-[76%_50%] opacity-85 sm:object-[72%_50%] sm:opacity-100"
          />
          {/* Calm obsidian reading scrim for left text + mobile legibility */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #10100F 0%, rgba(16,16,15,0.96) 36%, rgba(16,16,15,0.32) 64%, rgba(16,16,15,0.18) 100%)',
            }}
          />
          <div
            className="absolute inset-0 sm:hidden"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,16,15,0.92) 0%, rgba(16,16,15,0.68) 48%, rgba(16,16,15,0.92) 100%)',
            }}
          />
        </div>
      )}

      {/* Quiet Top Bar */}
      <header className="safe-top fixed inset-x-0 top-0 z-30 border-b border-[var(--border)] bg-[#10100F]/90">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => goToSlide(0)}
            className="pressable flex items-center gap-2.5"
          >
            <BrandMark size={20} />
            <span className="text-[15.5px] font-medium tracking-[-0.015em]">Cadence</span>
          </button>

          <nav aria-label="Разделы" className="hidden items-center gap-6 md:flex">
            {SLIDES.map((s, idx) => {
              const active = idx === slide;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`pressable text-[13.5px] ${
                    active
                      ? 'font-medium text-[#EFECE6]'
                      : 'text-[#A39E93] hover:text-[#EFECE6]'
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
            className="pressable h-8 rounded-[8px] bg-[#EFECE6] px-3.5 text-[13px] font-medium whitespace-nowrap text-[#10100F] hover:opacity-90"
          >
            Открыть трекер
          </button>
        </div>
      </header>

      {/* Main Slide Viewport */}
      <main className="relative z-10 flex h-dvh w-full items-center justify-center px-5 pt-16 pb-20 sm:px-8">
        <div key={slide} className={`${slideAnim} w-full max-w-[1120px]`}>
          {/* ================= SLIDE 0: EDITORIAL HERO ================= */}
          {slide === 0 && (
            <section className="max-w-[540px] text-left">
              <h1
                className="font-medium leading-[1.04] tracking-[-0.03em] text-[#EFECE6]"
                style={{ fontSize: 'clamp(2.35rem, 5.2vw, 4.25rem)' }}
              >
                Привычки без лишнего шума
              </h1>

              <p className="mt-5 max-w-[42ch] text-[16px] leading-[1.55] text-[#A39E93] sm:text-[18px]">
                Локальный трекер с фокус-хронометром, режимом отказа и нативными сборками для Android, Windows и Linux.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {primaryDownload.href ? (
                  <a
                    href={primaryDownload.href}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable flex h-11 items-center gap-2 rounded-[8px] bg-[#EFECE6] px-5 text-[14.5px] font-medium text-[#10100F] hover:opacity-92"
                  >
                    <DownloadSimple size={16} weight="bold" aria-hidden="true" />
                    <span>{primaryDownload.label}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToSlide(4)}
                    className="pressable flex h-11 items-center gap-2 rounded-[8px] bg-[#EFECE6] px-5 text-[14.5px] font-medium text-[#10100F] hover:opacity-92"
                  >
                    <DownloadSimple size={16} weight="bold" aria-hidden="true" />
                    <span>{primaryDownload.label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenFullApp}
                  className="pressable hover-bg flex h-11 items-center rounded-[8px] border border-[var(--border-strong)] bg-[#171614] px-5 text-[14.5px] font-medium text-[#EFECE6]"
                >
                  Открыть в браузере
                </button>
              </div>

              <p className="font-mono mt-8 text-[11.5px] text-[#757067]">
                {version} · Хранение локально · Без рекламы
              </p>
            </section>
          )}

          {/* ================= SLIDE 1: INTERACTIVE LEDGER ================= */}
          {slide === 1 && (
            <section className="mx-auto max-w-[840px]">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    className="font-medium leading-tight tracking-[-0.025em]"
                    style={{ fontSize: 'clamp(1.75rem, 3.4vw, 2.5rem)' }}
                  >
                    Попробуйте интерфейс
                  </h2>
                  <p className="mt-1.5 text-[14.5px] text-[#A39E93]">
                    Отметьте привычку или прибавьте стакан воды — ваш трекер откроется пустым.
                  </p>
                </div>

                <div className="inline-grid grid-cols-2 gap-1 rounded-[8px] border border-[var(--border)] bg-[#171614] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('desktop')}
                    className={`pressable flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12.5px] font-medium ${
                      viewMode === 'desktop'
                        ? 'surface-active text-[#EFECE6]'
                        : 'text-[#A39E93] hover:text-[#EFECE6]'
                    }`}
                  >
                    <Desktop size={14} />
                    ПК
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('phone')}
                    className={`pressable flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12.5px] font-medium ${
                      viewMode === 'phone'
                        ? 'surface-active text-[#EFECE6]'
                        : 'text-[#A39E93] hover:text-[#EFECE6]'
                    }`}
                  >
                    <DeviceMobile size={14} />
                    Телефон
                  </button>
                </div>
              </div>

              <div className="flex justify-center">
                <div
                  className={`card w-full overflow-hidden rounded-[12px] transition-[max-width] duration-300 ${
                    viewMode === 'phone' ? 'max-w-[360px]' : 'max-w-[840px]'
                  }`}
                >
                  {/* Preview Header */}
                  <div className="flex items-center justify-between border-b border-[var(--border)] bg-[#141311] px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-3">
                      <span className="text-[15px] font-medium">Сегодня</span>
                      <span className="font-mono text-[11.5px] text-[#757067]">25 дек</span>
                    </div>
                    <span className="font-mono rounded-[6px] border border-[var(--border)] bg-[#10100F] px-2 py-1 text-[11.5px] text-[#EFECE6]">
                      {doneCount}/{DEMO_HABITS.length} · {pct}%
                    </span>
                  </div>

                  {/* Preview Weekly Cadence Strip */}
                  <div className="grid grid-cols-7 gap-1 border-b border-[var(--border)] px-3 py-2.5 sm:px-5">
                    {DEMO_WEEK.map((d, idx) => {
                      const active = idx === 6;
                      const ratio = active ? totalRatio : d.ratio;
                      return (
                        <div
                          key={d.day}
                          className={`flex flex-col items-center gap-1 rounded-[6px] py-1.5 ${
                            active ? 'bg-[#21201D]' : ''
                          }`}
                        >
                          <span className="text-[10.5px] text-[#757067]">{d.day}</span>
                          <span className="font-mono text-[11.5px] text-[#EFECE6]">{d.num}</span>
                          <span className="h-[3px] w-5 overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                            <span
                              className="block h-full origin-left rounded-[2px] transition-[transform] duration-200 ease-out"
                              style={{
                                transform: `scaleX(${ratio})`,
                                backgroundColor: ratio >= 1 ? '#5EA87A' : '#D49A4A',
                              }}
                            />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Ruled Ledger Rows */}
                  <div className="divide-y divide-[var(--border)]">
                    {DEMO_HABITS.map((h) => {
                      const val = demoValues[h.id] ?? 0;
                      const done = val >= h.target;
                      const step = h.target >= 20 ? 5 : 1;
                      const ratio = Math.min(1, val / h.target);
                      return (
                        <div
                          key={h.id}
                          className={`flex min-h-[56px] items-center gap-3 px-3 py-2 sm:px-5 ${
                            done ? 'opacity-70' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleDemo(h)}
                            aria-pressed={done}
                            aria-label={h.name}
                            className="check-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px]"
                          >
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-[8px] border transition-colors"
                              style={{
                                backgroundColor: done ? h.color : 'transparent',
                                borderColor: done
                                  ? h.color
                                  : h.kind === 'quit'
                                    ? h.color
                                    : 'var(--border-strong)',
                              }}
                            >
                              {done ? (
                                h.kind === 'quit' ? (
                                  <ShieldCheck size={15} weight="fill" className="check-enter text-[#10100F]" />
                                ) : (
                                  <Check size={14} weight="bold" className="check-enter text-[#10100F]" />
                                )
                              ) : h.kind === 'quit' ? (
                                <ShieldCheck size={14} style={{ color: h.color }} />
                              ) : null}
                            </span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-[14px] font-medium ${
                                done ? 'text-[#A39E93] line-through' : 'text-[#EFECE6]'
                              }`}
                            >
                              {h.name}
                            </p>
                            {h.kind === 'counter' ? (
                              <div className="mt-1 flex items-center gap-2">
                                <span className="font-mono text-[11px] text-[#A39E93]">
                                  {val}/{h.target} {h.unit}
                                </span>
                                <span className="h-1 w-16 overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                                  <span
                                    className="block h-full origin-left rounded-[2px] transition-[transform] duration-200 ease-out"
                                    style={{ transform: `scaleX(${ratio})`, backgroundColor: h.color }}
                                  />
                                </span>
                              </div>
                            ) : h.kind === 'quit' ? (
                              <p className="text-[11.5px] text-[#757067]">
                                {done ? 'Чистый день' : 'Отказ'}
                              </p>
                            ) : null}
                          </div>

                          {h.kind === 'counter' ? (
                            <div className="flex items-center rounded-[8px] border border-[var(--border)] bg-[#10100F]">
                              <button
                                type="button"
                                onClick={() => stepDemo(h, -step)}
                                disabled={val <= 0}
                                aria-label={`Меньше ${h.name}`}
                                className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-l-[7px] text-[#A39E93] disabled:opacity-30"
                              >
                                <Minus size={12} weight="bold" />
                              </button>
                              <span className="h-4 w-px bg-[var(--border)]" />
                              <button
                                type="button"
                                onClick={() => stepDemo(h, step)}
                                aria-label={`Больше ${h.name}`}
                                className="pressable hover-bg flex h-8 w-8 items-center justify-center rounded-r-[7px] text-[#EFECE6]"
                              >
                                <Plus size={12} weight="bold" />
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono text-[11.5px] text-[#757067]">{h.streak}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 2: FOCUS CHRONOMETER ================= */}
          {slide === 2 && (
            <section className="mx-auto grid max-w-[960px] items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
              <div className="card flex flex-col items-center rounded-[12px] p-5 sm:p-8">
                <div className="inline-grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--border)] bg-[#10100F] p-1">
                  {FOCUS_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleMiniPreset(m)}
                      className={`pressable font-mono h-8 rounded-[6px] px-3 text-[11.5px] ${
                        miniPreset === m
                          ? 'surface-active text-[#EFECE6]'
                          : 'text-[#757067] hover:text-[#EFECE6]'
                      }`}
                    >
                      {m} м
                    </button>
                  ))}
                </div>

                <div className="my-5">
                  <ChronometerDial
                    size={212}
                    progress={miniProgress}
                    displayText={formatClock(miniSec)}
                    caption={AMBIENT_LIST.find((a) => a.id === ambient)?.label}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMiniReset}
                    aria-label="Сбросить таймер"
                    className="pressable hover-bg flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[#10100F] text-[#A39E93]"
                  >
                    <ArrowCounterClockwise size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleMiniToggle}
                    className="pressable flex h-10 min-w-[132px] items-center justify-center gap-2 rounded-[8px] bg-[#D49A4A] px-5 text-[13.5px] font-medium text-[#10100F] hover:bg-[#E0AA5C]"
                  >
                    {miniRunning ? (
                      <>
                        <Pause size={15} weight="fill" />
                        <span>Пауза</span>
                      </>
                    ) : (
                      <>
                        <Play size={15} weight="fill" />
                        <span>Старт</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-5 grid w-full grid-cols-4 gap-1 border-t border-[var(--border)] pt-4">
                  {AMBIENT_LIST.map(({ id, label, Icon }) => {
                    const active = ambient === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleAmbientPick(id)}
                        className={`pressable flex h-8 items-center justify-center gap-1 rounded-[6px] border text-[11.5px] ${
                          active
                            ? 'border-[var(--border-strong)] bg-[#21201D] text-[#EFECE6]'
                            : 'border-transparent text-[#757067] hover:text-[#EFECE6]'
                        }`}
                      >
                        <Icon size={12} weight={active ? 'fill' : 'regular'} />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-left">
                <h2
                  className="font-medium leading-[1.08] tracking-[-0.025em]"
                  style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)' }}
                >
                  Инструмент для глубокой работы
                </h2>
                <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-[#A39E93]">
                  Звук дождя, ровного шума или мягкого дрона генерируется прямо в браузере через Web Audio API — без скачиваемых файлов и пауз.
                </p>

                <dl className="mt-6 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                  <div className="py-3.5">
                    <dt className="text-[14px] font-medium text-[#EFECE6]">Фокус-цепочка</dt>
                    <dd className="mt-0.5 text-[13.5px] text-[#A39E93]">
                      Пошаговое прохождение незакрытых привычек с быстрым таймером на две минуты.
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-[14px] font-medium text-[#EFECE6]">Режим отказа</dt>
                    <dd className="mt-0.5 text-[13.5px] text-[#A39E93]">
                      Отдельный формат для привычек без срывов: сладкое, кофеин или ночная лента.
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-[14px] font-medium text-[#EFECE6]">Заморозка серий</dt>
                    <dd className="mt-0.5 text-[13.5px] text-[#A39E93]">
                      Один страховочный день в неделю сохраняет серию, если график неожиданно сбился.
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          {/* ================= SLIDE 3: PROGRESS MATRIX ================= */}
          {slide === 3 && (
            <section className="mx-auto max-w-[960px]">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    className="font-medium leading-tight tracking-[-0.025em]"
                    style={{ fontSize: 'clamp(1.75rem, 3.4vw, 2.5rem)' }}
                  >
                    Прогресс по реальным отметкам
                  </h2>
                  <p className="mt-1.5 text-[14.5px] text-[#A39E93]">
                    Матрица активности, ранг ритма и сравнение недель без искусственных накруток.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#757067]">
                  Пример данных
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                <div className="card rounded-[12px] p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14.5px] font-medium">14 недель активности</h3>
                    <span className="font-mono text-[11.5px] text-[#A39E93]">
                      {heatHover
                        ? `Н${heatHover.week + 1} Д${heatHover.day + 1} · ${heatHover.level}/4`
                        : 'Наведите на клетку'}
                    </span>
                  </div>

                  <div className="mt-5 overflow-x-auto pb-1">
                    <div className="inline-flex gap-1.5">
                      {SAMPLE_HEAT.map((col, wi) => (
                        <div key={wi} className="grid grid-rows-7 gap-1.5">
                          {col.map((lvl, di) => (
                            <button
                              key={`${wi}-${di}`}
                              type="button"
                              onMouseEnter={() => setHeatHover({ week: wi, day: di, level: lvl })}
                              onFocus={() => setHeatHover({ week: wi, day: di, level: lvl })}
                              onMouseLeave={() => setHeatHover(null)}
                              aria-label={`Неделя ${wi + 1}, день ${di + 1}`}
                              className="h-5 w-5 rounded-[4px] transition-opacity hover:opacity-80 sm:h-6 sm:w-6"
                              style={{ backgroundColor: HEAT_FILLS[lvl] }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="card rounded-[12px] p-5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-[12px] text-[#757067]">Уровень ритма</p>
                        <h3 className="mt-0.5 text-[20px] font-medium">Ур. 4 Поток</h3>
                      </div>
                      <span className="font-mono text-[13px] text-[#D49A4A]">1120 XP</span>
                    </div>
                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--ring-track)]">
                      <div
                        className="h-full origin-left rounded-[2px] bg-[#D49A4A]"
                        style={{ transform: 'scaleX(0.66)' }}
                      />
                    </div>
                    <p className="font-mono mt-2 text-[11.5px] text-[#757067]">
                      Осталось 380 XP до Мастера
                    </p>
                  </div>

                  <div className="card flex-1 rounded-[12px] p-5">
                    <p className="text-[12px] text-[#757067]">Итоги недели</p>
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="font-mono text-[32px] font-medium leading-none">88%</span>
                      <span className="font-mono text-[12px] text-[#5EA87A]">+18% к прошлой неделе</span>
                    </div>
                    <p className="font-mono mt-3 text-[11.5px] text-[#757067]">
                      145 мин фокуса · 24/27 привычек
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 4: DOWNLOADS ================= */}
          {slide === 4 && (
            <section className="mx-auto max-w-[980px]">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    className="font-medium leading-tight tracking-[-0.025em]"
                    style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.65rem)' }}
                  >
                    Скачать Cadence {version}
                  </h2>
                  <p className="mt-1.5 text-[14.5px] text-[#A39E93]">
                    Прямые сборки из GitHub Releases с автообновлением внутри приложения.
                  </p>
                </div>

                <a
                  href={releasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-[13px] text-[#A39E93] hover:text-[#EFECE6] hover:underline"
                >
                  Все релизы
                  <ArrowSquareOut size={14} />
                </a>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <article
                  className={`card flex flex-col rounded-[12px] p-4 sm:p-5 ${
                    os === 'android' ? 'border-[#D49A4A]/65' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <AndroidLogo size={20} className="text-[#A39E93]" />
                    {os === 'android' && (
                      <span className="font-mono text-[10px] text-[#D49A4A]">Ваша ОС</span>
                    )}
                  </div>
                  <h3 className="mt-4 text-[16px] font-medium">Android</h3>
                  <p className="mt-1 text-[12.5px] text-[#757067]">APK для Android 8+</p>
                  <div className="mt-auto pt-5">
                    <a
                      href={release?.androidApk?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`pressable flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2.5 text-[12.5px] font-medium ${
                        os === 'android'
                          ? 'bg-[#D49A4A] text-[#10100F] hover:bg-[#E0AA5C]'
                          : 'border border-[var(--border-strong)] bg-[#10100F] text-[#EFECE6] hover-bg'
                      }`}
                    >
                      <span>APK</span>
                      {release?.androidApk && (
                        <span className="font-mono text-[10.5px] opacity-75">{release.androidApk.sizeLabel}</span>
                      )}
                      {!release?.androidApk && loading && <span className="text-[11px] opacity-75">...</span>}
                    </a>
                  </div>
                </article>

                <article
                  className={`card flex flex-col rounded-[12px] p-4 sm:p-5 ${
                    os === 'windows' ? 'border-[#D49A4A]/65' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <WindowsLogo size={20} className="text-[#A39E93]" />
                    {os === 'windows' && (
                      <span className="font-mono text-[10px] text-[#D49A4A]">Ваша ОС</span>
                    )}
                  </div>
                  <h3 className="mt-4 text-[16px] font-medium">Windows</h3>
                  <p className="mt-1 text-[12.5px] text-[#757067]">Setup и Portable, x64</p>
                  <div className="mt-auto space-y-2 pt-5">
                    <a
                      href={release?.windowsSetup?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`pressable flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2.5 text-[12.5px] font-medium ${
                        os === 'windows'
                          ? 'bg-[#D49A4A] text-[#10100F] hover:bg-[#E0AA5C]'
                          : 'border border-[var(--border-strong)] bg-[#10100F] text-[#EFECE6] hover-bg'
                      }`}
                    >
                      <span>Setup</span>
                      {release?.windowsSetup && (
                        <span className="font-mono text-[10.5px] opacity-75">{release.windowsSetup.sizeLabel}</span>
                      )}
                    </a>
                    {release?.windowsPortable && (
                      <a
                        href={release.windowsPortable.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable hover-bg flex h-8 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[var(--border)] px-2 text-[11.5px] text-[#A39E93]"
                      >
                        <span>Portable</span>
                        <span className="font-mono text-[10px] opacity-75">{release.windowsPortable.sizeLabel}</span>
                      </a>
                    )}
                  </div>
                </article>

                <article
                  className={`card flex flex-col rounded-[12px] p-4 sm:p-5 ${
                    os === 'linux' ? 'border-[#D49A4A]/65' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <LinuxLogo size={20} className="text-[#A39E93]" />
                    {os === 'linux' && (
                      <span className="font-mono text-[10px] text-[#D49A4A]">Ваша ОС</span>
                    )}
                  </div>
                  <h3 className="mt-4 text-[16px] font-medium">Linux</h3>
                  <p className="mt-1 text-[12.5px] text-[#757067]">AppImage и .deb, x64</p>
                  <div className="mt-auto space-y-2 pt-5">
                    <a
                      href={release?.linuxAppImage?.url ?? releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`pressable flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2.5 text-[12.5px] font-medium ${
                        os === 'linux'
                          ? 'bg-[#D49A4A] text-[#10100F] hover:bg-[#E0AA5C]'
                          : 'border border-[var(--border-strong)] bg-[#10100F] text-[#EFECE6] hover-bg'
                      }`}
                    >
                      <span>AppImage</span>
                      {release?.linuxAppImage && (
                        <span className="font-mono text-[10.5px] opacity-75">{release.linuxAppImage.sizeLabel}</span>
                      )}
                    </a>
                    {release?.linuxDeb && (
                      <a
                        href={release.linuxDeb.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable hover-bg flex h-8 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[var(--border)] px-2 text-[11.5px] text-[#A39E93]"
                      >
                        <span>.deb</span>
                        <span className="font-mono text-[10px] opacity-75">{release.linuxDeb.sizeLabel}</span>
                      </a>
                    )}
                  </div>
                </article>

                <article className="card flex flex-col rounded-[12px] p-4 sm:p-5">
                  <Globe size={20} className="text-[#A39E93]" />
                  <h3 className="mt-4 text-[16px] font-medium">Web</h3>
                  <p className="mt-1 text-[12.5px] text-[#757067]">Работает в любом браузере</p>
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={onOpenFullApp}
                      className="pressable flex h-9 w-full items-center justify-center rounded-[8px] bg-[#EFECE6] text-[13px] font-medium text-[#10100F] hover:opacity-90"
                    >
                      Открыть
                    </button>
                  </div>
                </article>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-[12.5px] text-[#757067]">
                <span>Cadence {version} · Локальное хранение, без рекламы и трекинга</span>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-[#A39E93] hover:text-[#EFECE6]"
                >
                  <GithubLogo size={14} />
                  blinoed-UWU/cadence-habits
                </a>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Signature Bottom Calibrated Horological Slide Ruler */}
      <footer className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[#10100F]/92">
        <div className="mx-auto flex h-12 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#A39E93]">
              0{slide + 1}/0{SLIDES.length}
            </span>
            <span className="hidden text-[12.5px] text-[#757067] sm:inline">
              {SLIDES[slide].title}
            </span>
          </div>

          {/* 48-tick calibrated slide ruler */}
          <div
            role="tablist"
            aria-label="Навигация по слайдам"
            className="hidden items-end gap-[5px] sm:flex"
          >
            {Array.from({ length: RULER_TICKS }).map((_, idx) => {
              const isSlideStop =
                idx === 0 ||
                idx === Math.round((RULER_TICKS - 1) * 0.25) ||
                idx === Math.round((RULER_TICKS - 1) * 0.5) ||
                idx === Math.round((RULER_TICKS - 1) * 0.75) ||
                idx === RULER_TICKS - 1;
              const isPassed = idx <= activeTickIndex;
              const isCurrent = Math.abs(idx - activeTickIndex) <= 1;

              if (isSlideStop) {
                const targetIdx =
                  idx === 0
                    ? 0
                    : idx === Math.round((RULER_TICKS - 1) * 0.25)
                      ? 1
                      : idx === Math.round((RULER_TICKS - 1) * 0.5)
                        ? 2
                        : idx === Math.round((RULER_TICKS - 1) * 0.75)
                          ? 3
                          : 4;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={targetIdx === slide}
                    aria-label={SLIDES[targetIdx].label}
                    onClick={() => goToSlide(targetIdx)}
                    className="flex h-6 w-2.5 items-end justify-center pb-1"
                  >
                    <span
                      className="block w-[1.5px] rounded-[1px] transition-colors duration-200"
                      style={{
                        height: targetIdx === slide ? 16 : 11,
                        backgroundColor:
                          targetIdx === slide
                            ? '#D49A4A'
                            : isPassed
                              ? '#A39E93'
                              : 'rgba(239,236,230,0.2)',
                      }}
                    />
                  </button>
                );
              }

              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="mb-1 block w-[1px] rounded-[1px] transition-colors duration-200"
                  style={{
                    height: isCurrent ? 7 : 5,
                    backgroundColor: isCurrent
                      ? '#D49A4A'
                      : isPassed
                        ? 'rgba(239,236,230,0.3)'
                        : 'rgba(239,236,230,0.1)',
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile compact step buttons */}
            <div className="flex items-center gap-1.5 sm:hidden">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={s.label}
                  onClick={() => goToSlide(idx)}
                  className="h-1.5 rounded-[1px] transition-all duration-200"
                  style={{
                    width: idx === slide ? 18 : 6,
                    backgroundColor: idx === slide ? '#D49A4A' : 'rgba(239,236,230,0.24)',
                  }}
                />
              ))}
            </div>

            {nextMeta ? (
              <button
                type="button"
                onClick={() => stepSlide(1)}
                className="pressable hidden items-center gap-1.5 text-[12.5px] text-[#A39E93] hover:text-[#EFECE6] sm:flex"
              >
                <span>{nextMeta.title}</span>
                <ArrowDown size={12} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToSlide(0)}
                className="pressable hidden text-[12.5px] text-[#A39E93] hover:text-[#EFECE6] sm:inline"
              >
                В начало
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
