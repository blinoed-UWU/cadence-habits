import type { ComponentType } from 'react';
import {
  Barbell,
  Bicycle,
  BookOpen,
  Brain,
  Code,
  Coffee,
  Drop,
  Heart,
  Leaf,
  MoonStars,
  MusicNotes,
  PencilSimple,
  SneakerMove,
  Sparkle,
  SunHorizon,
  Translate,
  type IconProps,
} from '@phosphor-icons/react';
import type { HabitColor, HabitIconName, TimeOfDay } from '../types/habit';

export interface ColorToken {
  id: HabitColor;
  label: string;
  swatch: string;
  softBg: string;
  darkSoftBg: string;
  ink: string;
  darkInk: string;
}

export const HABIT_COLORS: Record<HabitColor, ColorToken> = {
  blue: {
    id: 'blue',
    label: 'Синий',
    swatch: '#0071E3',
    softBg: 'rgba(0, 113, 227, 0.12)',
    darkSoftBg: 'rgba(41, 151, 255, 0.18)',
    ink: '#0062C4',
    darkInk: '#54ADFF',
  },
  emerald: {
    id: 'emerald',
    label: 'Зелёный',
    swatch: '#34C759',
    softBg: 'rgba(52, 199, 89, 0.14)',
    darkSoftBg: 'rgba(48, 209, 88, 0.18)',
    ink: '#1F7E37',
    darkInk: '#4CE073',
  },
  amber: {
    id: 'amber',
    label: 'Янтарный',
    swatch: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.15)',
    darkSoftBg: 'rgba(255, 159, 10, 0.18)',
    ink: '#A15C00',
    darkInk: '#FFB340',
  },
  rose: {
    id: 'rose',
    label: 'Коралловый',
    swatch: '#FF375F',
    softBg: 'rgba(255, 55, 95, 0.12)',
    darkSoftBg: 'rgba(255, 69, 98, 0.18)',
    ink: '#C71F45',
    darkInk: '#FF6B8A',
  },
  indigo: {
    id: 'indigo',
    label: 'Индиго',
    swatch: '#5E5CE6',
    softBg: 'rgba(94, 92, 230, 0.12)',
    darkSoftBg: 'rgba(125, 122, 255, 0.18)',
    ink: '#4341B8',
    darkInk: '#9B98FF',
  },
  teal: {
    id: 'teal',
    label: 'Бирюзовый',
    swatch: '#00A3A3',
    softBg: 'rgba(0, 163, 163, 0.13)',
    darkSoftBg: 'rgba(64, 200, 224, 0.18)',
    ink: '#007070',
    darkInk: '#5CE1F5',
  },
};

export const HABIT_COLOR_LIST: ColorToken[] = Object.values(HABIT_COLORS);

export const HABIT_ICON_COMPONENTS: Record<HabitIconName, ComponentType<IconProps>> = {
  SneakerMove,
  BookOpen,
  Drop,
  SunHorizon,
  Brain,
  Barbell,
  Translate,
  Code,
  MoonStars,
  Leaf,
  MusicNotes,
  Heart,
  PencilSimple,
  Coffee,
  Bicycle,
  Sparkle,
};

export const HABIT_ICON_LIST: { name: HabitIconName; label: string }[] = [
  { name: 'SneakerMove', label: 'Бег' },
  { name: 'BookOpen', label: 'Чтение' },
  { name: 'Drop', label: 'Вода' },
  { name: 'SunHorizon', label: 'Утро' },
  { name: 'Brain', label: 'Фокус' },
  { name: 'Barbell', label: 'Сила' },
  { name: 'Translate', label: 'Языки' },
  { name: 'Code', label: 'Код' },
  { name: 'MoonStars', label: 'Сон' },
  { name: 'Leaf', label: 'Здоровье' },
  { name: 'MusicNotes', label: 'Музыка' },
  { name: 'Heart', label: 'Забота' },
  { name: 'PencilSimple', label: 'Записи' },
  { name: 'Coffee', label: 'Перерыв' },
  { name: 'Bicycle', label: 'Велосипед' },
  { name: 'Sparkle', label: 'Ритуал' },
];

export const TIME_OF_DAY_OPTIONS: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Утро' },
  { value: 'afternoon', label: 'День' },
  { value: 'evening', label: 'Вечер' },
  { value: 'anytime', label: 'В любое время' },
];

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Утро',
  afternoon: 'День',
  evening: 'Вечер',
  anytime: 'В любое время',
};
