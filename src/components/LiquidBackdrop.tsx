export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--bg-canvas)]"
    >
      {/* Subtle deep sapphire atmospheric light */}
      <div
        className="ambient-orb-a absolute -top-[18%] left-[8%] h-[520px] w-[520px] rounded-full blur-[110px] opacity-[0.22] dark:opacity-[0.26]"
        style={{
          background: 'radial-gradient(circle, #4C9AFF 0%, rgba(76, 154, 255, 0) 70%)',
        }}
      />
      {/* Soft indigo glow */}
      <div
        className="ambient-orb-b absolute top-[22%] -right-[10%] h-[480px] w-[480px] rounded-full blur-[120px] opacity-[0.16] dark:opacity-[0.22]"
        style={{
          background: 'radial-gradient(circle, #6E6AF6 0%, rgba(110, 106, 246, 0) 70%)',
        }}
      />
      {/* Calm emerald / teal reflection near bottom */}
      <div
        className="ambient-orb-c absolute -bottom-[16%] left-[24%] h-[460px] w-[560px] rounded-full blur-[120px] opacity-[0.14] dark:opacity-[0.18]"
        style={{
          background: 'radial-gradient(circle, #34D399 0%, rgba(52, 211, 153, 0) 72%)',
        }}
      />
      {/* Subtle vignette for eye comfort in dark mode */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(circle at 50% 40%, rgba(7, 9, 14, 0) 0%, rgba(7, 9, 14, 0.55) 100%)',
        }}
      />
    </div>
  );
}
