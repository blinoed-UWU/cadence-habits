import { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  suffix?: string;
  className?: string;
}

export function AnimatedNumber({ value, suffix = '', className = '' }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const motionValue = useMotionValue(value);
  const springValue = useSpring(motionValue, {
    stiffness: 260,
    damping: 30,
    mass: 0.7,
  });

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  useEffect(() => {
    const unsubscribe = springValue.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = `${Math.round(latest)}${suffix}`;
      }
    });
    return unsubscribe;
  }, [springValue, suffix]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {Math.round(value)}
      {suffix}
    </span>
  );
}
