import { motion } from 'motion/react';
import {
  ChartLineUp,
  CheckCircle,
  SlidersHorizontal,
  Timer,
} from '@phosphor-icons/react';
import type { ViewTab } from '../types/habit';
import { SPRING_LENS, SPRING_TACTILE } from '../lib/motion';

interface MobileBottomDockProps {
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  layoutScope?: string;
}

const DOCK_ITEMS: { id: ViewTab; label: string; Icon: typeof CheckCircle }[] = [
  { id: 'today', label: 'Сегодня', Icon: CheckCircle },
  { id: 'focus', label: 'Фокус', Icon: Timer },
  { id: 'insights', label: 'Аналитика', Icon: ChartLineUp },
  { id: 'manage', label: 'Привычки', Icon: SlidersHorizontal },
];

export function MobileBottomDock({
  activeTab,
  onChangeTab,
  layoutScope = 'app',
}: MobileBottomDockProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 sm:hidden"
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))' }}
    >
      <nav
        aria-label="Мобильная навигация"
        className="liquid-glass-dock pointer-events-auto grid w-full max-w-[390px] grid-cols-4 rounded-[28px] p-1.5"
      >
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <motion.button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={{ scale: 0.91 }}
              transition={SPRING_TACTILE}
              onClick={() => onChangeTab(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[22px] py-2 transition-colors ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`${layoutScope}-dock-lens`}
                  transition={SPRING_LENS}
                  className="liquid-glass-lens absolute inset-0 rounded-[22px]"
                />
              )}
              <Icon
                size={20}
                weight={active ? 'fill' : 'regular'}
                className={`relative z-10 transition-colors ${
                  active ? 'text-[var(--accent)]' : ''
                }`}
                aria-hidden="true"
              />
              <span className="relative z-10 text-[10.5px] font-medium leading-tight whitespace-nowrap">
                {label}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
}
