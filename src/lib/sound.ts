const SOUND_KEY = 'cadence.sound.v1';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // Ignore storage issues.
  }
  return true;
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage issues.
  }
}

function playTone(
  freq: number,
  duration: number,
  volume: number,
  delay = 0,
  type: OscillatorType = 'sine',
  endFreq?: number
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Subtle wooden click for tab switches, counters, and mood taps. */
export function playTap(enabled: boolean) {
  if (!enabled) return;
  playTone(420, 0.055, 0.032, 0, 'triangle', 280);
}

/** Calm harmonic bell for checking off a habit. */
export function playComplete(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0.18, 0.045, 0, 'sine'); // D5
  playTone(880, 0.24, 0.032, 0.045, 'sine'); // A5
}

/** Gentle 3-note chord when closing a day at 100% or creating a habit. */
export function playCelebration(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.26, 0.042, 0, 'sine'); // C5
  playTone(659.25, 0.28, 0.038, 0.06, 'sine'); // E5
  playTone(783.99, 0.36, 0.034, 0.12, 'sine'); // G5
}

/** Soft resonant chime when Focus timer completes. */
export function playTimerDone(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.45, 0.05, 0, 'sine'); // A4
  playTone(554.37, 0.5, 0.042, 0.14, 'sine'); // C#5
  playTone(659.25, 0.65, 0.038, 0.28, 'sine'); // E5
}
