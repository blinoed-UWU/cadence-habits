import type { Transition, Variants } from 'motion/react';

/** Organic Apple-fluid springs — zero wooden/stiff feel. */
export const SPRING_LIQUID: Transition = {
  type: 'spring',
  stiffness: 250,
  damping: 21,
  mass: 0.85,
};

export const SPRING_TACTILE: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 19,
  mass: 0.68,
};

export const SPRING_GENTLE: Transition = {
  type: 'spring',
  stiffness: 210,
  damping: 24,
  mass: 0.95,
};

export const SPRING_LENS: Transition = {
  type: 'spring',
  stiffness: 310,
  damping: 25,
  mass: 0.78,
};

// Backwards-compatible aliases upgraded to fluid springs
export const SPRING_CALM: Transition = SPRING_LIQUID;
export const SPRING_SNAPPY: Transition = SPRING_LENS;
export const SPRING_SHEET: Transition = SPRING_GENTLE;

export const EASE_OUT_CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const VIEW_TRANSITION_VARIANTS: Variants = {
  initial: { opacity: 0, y: 14, filter: 'blur(5px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: SPRING_GENTLE,
  },
  exit: {
    opacity: 0,
    y: -8,
    filter: 'blur(4px)',
    transition: { duration: 0.16, ease: EASE_OUT_CALM },
  },
};

export const MODAL_PANEL_VARIANTS: Variants = {
  initial: { opacity: 0, scale: 0.93, y: 16, filter: 'blur(4px)' },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: SPRING_LIQUID,
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 12,
    filter: 'blur(3px)',
    transition: { duration: 0.17, ease: EASE_OUT_CALM },
  },
};

export const SHEET_PANEL_VARIANTS: Variants = {
  initial: { opacity: 0.7, x: '100%' },
  animate: {
    opacity: 1,
    x: 0,
    transition: SPRING_GENTLE,
  },
  exit: {
    opacity: 0.65,
    x: '100%',
    transition: { duration: 0.22, ease: EASE_OUT_CALM },
  },
};
