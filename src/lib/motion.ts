import type { Transition, Variants } from 'motion/react';

export const SPRING_CALM: Transition = {
  type: 'spring',
  stiffness: 310,
  damping: 30,
  mass: 0.9,
};

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 440,
  damping: 34,
  mass: 0.72,
};

export const SPRING_SHEET: Transition = {
  type: 'spring',
  stiffness: 290,
  damping: 34,
  mass: 1,
};

export const EASE_OUT_CALM: [number, number, number, number] = [0.23, 1, 0.32, 1];

export const VIEW_TRANSITION_VARIANTS: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_OUT_CALM },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.16, ease: EASE_OUT_CALM },
  },
};

export const MODAL_PANEL_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 10 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRING_CALM,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.16, ease: EASE_OUT_CALM },
  },
};

export const SHEET_PANEL_VARIANTS: Variants = {
  initial: { opacity: 0.65, x: '100%' },
  animate: {
    opacity: 1,
    x: 0,
    transition: SPRING_SHEET,
  },
  exit: {
    opacity: 0.6,
    x: '100%',
    transition: { duration: 0.22, ease: EASE_OUT_CALM },
  },
};
