import { type ReactNode, useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  as?: 'section' | 'article' | 'div';
}

export function GlassCard({
  children,
  className = '',
  interactive = false,
  as = 'section',
}: GlassCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const sheenOpacity = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 180, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 180, damping: 24 });
  const springOpacity = useSpring(sheenOpacity, { stiffness: 200, damping: 28 });

  const glareBg = useMotionTemplate`radial-gradient(320px circle at ${springX}px ${springY}px, rgba(255, 255, 255, 0.085), transparent 65%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
    sheenOpacity.set(1);
  };

  const handlePointerLeave = () => {
    sheenOpacity.set(0);
  };

  const Tag = as === 'article' ? motion.article : as === 'div' ? motion.div : motion.section;

  return (
    <Tag
      ref={ref as never}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={interactive ? { y: -3 } : undefined}
      className={`liquid-glass overflow-hidden ${className}`}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background: glareBg,
          opacity: springOpacity,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </Tag>
  );
}
