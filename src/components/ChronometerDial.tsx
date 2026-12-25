interface ChronometerDialProps {
  size: number;
  progress: number;
  displayText: string;
  caption?: string;
  accentColor?: string;
  compact?: boolean;
}

const TOTAL_TICKS = 60;

export function ChronometerDial({
  size,
  progress,
  displayText,
  caption,
  accentColor = 'var(--accent)',
  compact = false,
}: ChronometerDialProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.46;
  const trackR = size * 0.37;
  const trackStroke = compact ? 3 : 4;
  const circ = 2 * Math.PI * trackR;
  const offset = circ * (1 - clamped);
  const elapsedTicks = Math.round(clamped * TOTAL_TICKS);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="block"
      >
        {/* 60-tick calibrated horological scale */}
        {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
          const isMajor = idx % 5 === 0;
          const isActive = idx < elapsedTicks;
          const angle = (idx / TOTAL_TICKS) * Math.PI * 2 - Math.PI / 2;
          const innerLen = isMajor ? (compact ? 6 : 10) : compact ? 3 : 5;
          const r1 = outerR - innerLen;
          const r2 = outerR;
          const x1 = cx + Math.cos(angle) * r1;
          const y1 = cy + Math.sin(angle) * r1;
          const x2 = cx + Math.cos(angle) * r2;
          const y2 = cy + Math.sin(angle) * r2;

          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? accentColor : isMajor ? 'var(--text-tertiary)' : 'var(--border-strong)'}
              strokeWidth={isMajor ? (compact ? 1.25 : 1.6) : 1}
              strokeOpacity={isActive ? 1 : isMajor ? 0.85 : 0.6}
              strokeLinecap="round"
            />
          );
        })}

        {/* Recessed sweep track */}
        <circle
          cx={cx}
          cy={cy}
          r={trackR}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={trackStroke}
        />

        {/* Active brass sweep arc */}
        {clamped > 0 && (
          <circle
            cx={cx}
            cy={cy}
            r={trackR}
            fill="none"
            stroke={accentColor}
            strokeWidth={trackStroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            className="ring-progress"
          />
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <span
          className={`font-mono font-medium leading-none tracking-[-0.02em] text-[var(--text-primary)] ${
            compact ? 'text-[22px]' : 'text-[40px]'
          }`}
        >
          {displayText}
        </span>
        {caption && (
          <span
            className={`mt-2 max-w-[140px] truncate text-[var(--text-secondary)] ${
              compact ? 'text-[11px]' : 'text-[12.5px]'
            }`}
          >
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}
