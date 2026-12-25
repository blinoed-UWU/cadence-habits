import { useEffect, useRef } from 'react';

interface ShowcaseCanvasProps {
  activeSlide: number;
}

type RGB = [number, number, number];

interface SlidePalette {
  a: RGB;
  b: RGB;
  c: RGB;
}

const SLIDE_PALETTES: SlidePalette[] = [
  { a: [94, 92, 230], b: [56, 189, 248], c: [10, 132, 255] }, // 0 Hero: indigo / cyan / blue
  { a: [48, 209, 88], b: [34, 211, 238], c: [99, 102, 241] }, // 1 Sandbox: emerald / teal / indigo
  { a: [139, 92, 246], b: [59, 130, 246], c: [79, 70, 229] }, // 2 Focus: violet / blue / indigo
  { a: [6, 182, 212], b: [16, 185, 129], c: [14, 165, 233] }, // 3 Analytics: cyan / emerald / sky
  { a: [168, 85, 247], b: [99, 102, 241], c: [244, 63, 94] }, // 4 Bento: purple / indigo / rose
  { a: [10, 132, 255], b: [56, 189, 248], c: [48, 209, 88] }, // 5 Download: blue / cyan / emerald
];

interface Particle {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  alpha: number;
  depth: number;
  colorIdx: 0 | 1 | 2;
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function createParticles(count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i += 1) {
    list.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      speedX: (Math.random() - 0.5) * 0.00018,
      speedY: -0.00008 - Math.random() * 0.00022,
      alpha: 0.16 + Math.random() * 0.45,
      depth: 0.4 + Math.random() * 0.8,
      colorIdx: (i % 3) as 0 | 1 | 2,
    });
  }
  return list;
}

export function ShowcaseCanvas({ activeSlide }: ShowcaseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slideRef = useRef(activeSlide);
  slideRef.current = activeSlide;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const particles = createParticles(64);
    const currentColors: SlidePalette = {
      a: [...SLIDE_PALETTES[0].a],
      b: [...SLIDE_PALETTES[0].b],
      c: [...SLIDE_PALETTES[0].c],
    };

    let width = 0;
    let height = 0;
    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let smoothSlide = slideRef.current;
    let running = !document.hidden;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawRibbon = (
      t: number,
      baseYRatio: number,
      amplitude: number,
      thickness: number,
      rgb: RGB,
      opacity: number,
      phase: number,
      driftY: number
    ) => {
      const grad = ctx.createLinearGradient(0, height * baseYRatio, width, height * (baseYRatio + 0.14));
      grad.addColorStop(0, `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, 0)`);
      grad.addColorStop(0.28, `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, ${opacity})`);
      grad.addColorStop(0.68, `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, ${opacity * 0.8})`);
      grad.addColorStop(1, `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, 0)`);

      const steps = 16;
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const x = -width * 0.08 + u * width * 1.16;
        const wave =
          Math.sin(u * 3.1 + t * 0.42 + phase) * amplitude +
          Math.cos(u * 1.7 - t * 0.28 + phase * 1.4) * (amplitude * 0.45);
        const y = height * baseYRatio + wave + driftY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      for (let i = steps; i >= 0; i -= 1) {
        const u = i / steps;
        const x = -width * 0.08 + u * width * 1.16;
        const wave =
          Math.sin(u * 3.1 + t * 0.42 + phase) * amplitude +
          Math.cos(u * 1.7 - t * 0.28 + phase * 1.4) * (amplitude * 0.45);
        const ribbonWidth = thickness * (0.65 + 0.35 * Math.sin(u * Math.PI));
        const y = height * baseYRatio + wave + driftY + ribbonWidth;
        ctx.lineTo(x, y);
      }

      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const drawFrame = (nowMs: number) => {
      const t = nowMs * 0.001;
      const targetPalette = SLIDE_PALETTES[slideRef.current] ?? SLIDE_PALETTES[0];
      const colorEase = reducedMotion ? 1 : 0.035;

      for (let i = 0; i < 3; i += 1) {
        currentColors.a[i] = lerp(currentColors.a[i], targetPalette.a[i], colorEase);
        currentColors.b[i] = lerp(currentColors.b[i], targetPalette.b[i], colorEase);
        currentColors.c[i] = lerp(currentColors.c[i], targetPalette.c[i], colorEase);
      }

      smoothSlide = lerp(smoothSlide, slideRef.current, reducedMotion ? 1 : 0.045);
      pointerX = lerp(pointerX, targetPointerX, 0.04);
      pointerY = lerp(pointerY, targetPointerY, 0.04);

      // Deep void OLED base
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, width, height);

      // Volumetric ambient radial orbs
      const orb1X = width * (0.24 + 0.08 * Math.sin(t * 0.16 + smoothSlide * 0.9)) + pointerX * 26;
      const orb1Y = height * (0.26 + 0.08 * Math.cos(t * 0.13 + smoothSlide * 0.6)) + pointerY * 22;
      const g1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, Math.max(width, height) * 0.48);
      g1.addColorStop(0, `rgba(${currentColors.a[0] | 0}, ${currentColors.a[1] | 0}, ${currentColors.a[2] | 0}, 0.24)`);
      g1.addColorStop(0.55, `rgba(${currentColors.a[0] | 0}, ${currentColors.a[1] | 0}, ${currentColors.a[2] | 0}, 0.05)`);
      g1.addColorStop(1, 'rgba(5, 5, 8, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const orb2X = width * (0.78 - 0.09 * Math.cos(t * 0.14 + smoothSlide * 0.7)) - pointerX * 24;
      const orb2Y = height * (0.72 + 0.08 * Math.sin(t * 0.11 + smoothSlide * 0.5)) - pointerY * 20;
      const g2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, Math.max(width, height) * 0.46);
      g2.addColorStop(0, `rgba(${currentColors.b[0] | 0}, ${currentColors.b[1] | 0}, ${currentColors.b[2] | 0}, 0.20)`);
      g2.addColorStop(0.55, `rgba(${currentColors.b[0] | 0}, ${currentColors.b[1] | 0}, ${currentColors.b[2] | 0}, 0.04)`);
      g2.addColorStop(1, 'rgba(5, 5, 8, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Additive silk aurora ribbons
      ctx.globalCompositeOperation = 'screen';
      const slideShift = Math.sin(smoothSlide * 0.85) * 44;
      drawRibbon(t, 0.26, 48, 128, currentColors.a, 0.14, 0.2, slideShift);
      drawRibbon(t * 0.85, 0.52, 56, 152, currentColors.b, 0.11, 2.1, -slideShift * 0.8);
      drawRibbon(t * 1.1, 0.72, 36, 98, currentColors.c, 0.1, 4.0, slideShift * 0.5);

      // Parallax particles
      const paletteArr = [currentColors.a, currentColors.b, currentColors.c];
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!reducedMotion) {
          p.x += p.speedX;
          p.y += p.speedY;
          if (p.y < -0.04) p.y = 1.04;
          if (p.x < -0.04) p.x = 1.04;
          if (p.x > 1.04) p.x = -0.04;
        }
        const px = p.x * width + pointerX * 28 * p.depth;
        const rawPy = (p.y - smoothSlide * 0.06 * p.depth) % 1;
        const py = (rawPy < 0 ? rawPy + 1 : rawPy) * height + pointerY * 22 * p.depth;
        const rgb = paletteArr[p.colorIdx];
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, ${p.alpha})`;
        ctx.fill();
      }

      // Soft bottom vignette for crisp text readability
      ctx.globalCompositeOperation = 'source-over';
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      vignette.addColorStop(0, 'rgba(5, 5, 8, 0)');
      vignette.addColorStop(1, 'rgba(5, 5, 8, 0.62)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
    };

    const loop = (now: number) => {
      if (!running) return;
      drawFrame(now);
      rafId = window.requestAnimationFrame(loop);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        running = true;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetPointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    resize();
    drawFrame(performance.now());

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(loop);
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
