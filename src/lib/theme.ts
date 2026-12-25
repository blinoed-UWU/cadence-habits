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
    label: 'Сланец',
    swatch: '#5B8FC9',
    softBg: 'rgba(91, 143, 201, 0.12)',
    darkSoftBg: 'rgba(91, 143, 201, 0.16)',
    ink: '#316296',
    darkInk: '#8BB5E3',
  },
  emerald: {
    id: 'emerald',
    label: 'Шалфей',
    swatch: '#5EA87A',
    softBg: 'rgba(94, 168, 122, 0.13)',
    darkSoftBg: 'rgba(94, 168, 122, 0.16)',
    ink: '#2F7A4D',
    darkInk: '#84C59B',
  },
  amber: {
    id: 'amber',
    label: 'Латунь',
    swatch: '#D49A4A',
    softBg: 'rgba(158, 104, 34, 0.12)',
    darkSoftBg: 'rgba(212, 154, 74, 0.16)',
    ink: '#8C5B1B',
    darkInk: '#E3B46F',
  },
  rose: {
    id: 'rose',
    label: 'Терракота',
    swatch: '#CF6E68',
    softBg: 'rgba(207, 110, 104, 0.12)',
    darkSoftBg: 'rgba(207, 110, 104, 0.16)',
    ink: '#9E3E38',
    darkInk: '#E39792',
  },
  indigo: {
    id: 'indigo',
    label: 'Ирис',
    swatch: '#837EC9',
    softBg: 'rgba(131, 126, 201, 0.12)',
    darkSoftBg: 'rgba(131, 126, 201, 0.16)',
    ink: '#514C96',
    darkInk: '#ACA8E0',
  },
  teal: {
    id: 'teal',
    label: 'Нефрит',
    swatch: '#4F9E99',
    softBg: 'rgba(79, 158, 153, 0.12)',
    darkSoftBg: 'rgba(79, 158, 153, 0.16)',
    ink: '#2C6E6A',
    darkInk: '#7DC2BD',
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
