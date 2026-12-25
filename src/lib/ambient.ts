export type AmbientMode = 'off' | 'rain' | 'white' | 'drone';

export const AMBIENT_OPTIONS: { id: AmbientMode; label: string; shortLabel: string }[] = [
  { id: 'off', label: 'Тишина', shortLabel: 'Тишина' },
  { id: 'rain', label: 'Дождь', shortLabel: 'Дождь' },
  { id: 'white', label: 'Шум', shortLabel: 'Шум' },
  { id: 'drone', label: 'Космос', shortLabel: 'Космос' },
];

const FADE_SEC = 0.4;

let ctx: AudioContext | null = null;
let activeBus: {
  gain: GainNode;
  cleanup: () => void;
} | null = null;
let activeMode: AmbientMode = 'off';

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function createNoiseBuffer(audioCtx: AudioContext, type: 'pink' | 'brown', seconds = 3): AudioBuffer {
  const length = Math.floor(audioCtx.sampleRate * seconds);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const output = buffer.getChannelData(0);

  if (type === 'brown') {
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      output[i] = lastOut * 3.1;
    }
  } else {
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
      b6 = white * 0.115926;
    }
  }

  return buffer;
}

function fadeOutAndDispose(bus: { gain: GainNode; cleanup: () => void } | null, audioCtx: AudioContext | null) {
  if (!bus) return;
  if (!audioCtx) {
    bus.cleanup();
    return;
  }
  const now = audioCtx.currentTime;
  try {
    bus.gain.gain.cancelScheduledValues(now);
    bus.gain.gain.setValueAtTime(Math.max(0.0001, bus.gain.gain.value), now);
    bus.gain.gain.linearRampToValueAtTime(0, now + FADE_SEC);
  } catch {
    // Ignore scheduling errors on closed context.
  }
  window.setTimeout(() => {
    try {
      bus.cleanup();
    } catch {
      // Safe cleanup.
    }
  }, Math.round(FADE_SEC * 1000) + 60);
}

function buildRainBus(audioCtx: AudioContext): { gain: GainNode; cleanup: () => void } {
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0, audioCtx.currentTime);
  master.connect(audioCtx.destination);

  const brown = audioCtx.createBufferSource();
  brown.buffer = createNoiseBuffer(audioCtx, 'brown', 4);
  brown.loop = true;

  const lowpass = audioCtx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(920, audioCtx.currentTime);

  const bodyGain = audioCtx.createGain();
  bodyGain.gain.setValueAtTime(0.32, audioCtx.currentTime);

  brown.connect(lowpass);
  lowpass.connect(bodyGain);
  bodyGain.connect(master);

  const drops = audioCtx.createBufferSource();
  drops.buffer = createNoiseBuffer(audioCtx, 'pink', 3);
  drops.loop = true;

  const bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(2400, audioCtx.currentTime);
  bandpass.Q.setValueAtTime(0.75, audioCtx.currentTime);

  const lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.18, audioCtx.currentTime);
  const lfoDepth = audioCtx.createGain();
  lfoDepth.gain.setValueAtTime(600, audioCtx.currentTime);
  lfo.connect(lfoDepth);
  lfoDepth.connect(bandpass.frequency);

  const dropsGain = audioCtx.createGain();
  dropsGain.gain.setValueAtTime(0.14, audioCtx.currentTime);

  drops.connect(bandpass);
  bandpass.connect(dropsGain);
  dropsGain.connect(master);

  brown.start();
  drops.start();
  lfo.start();

  return {
    gain: master,
    cleanup: () => {
      brown.stop();
      drops.stop();
      lfo.stop();
      master.disconnect();
    },
  };
}

function buildWhiteBus(audioCtx: AudioContext): { gain: GainNode; cleanup: () => void } {
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0, audioCtx.currentTime);
  master.connect(audioCtx.destination);

  const source = audioCtx.createBufferSource();
  source.buffer = createNoiseBuffer(audioCtx, 'pink', 4);
  source.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, audioCtx.currentTime);

  const level = audioCtx.createGain();
  level.gain.setValueAtTime(0.24, audioCtx.currentTime);

  source.connect(filter);
  filter.connect(level);
  level.connect(master);

  source.start();

  return {
    gain: master,
    cleanup: () => {
      source.stop();
      master.disconnect();
    },
  };
}

function buildDroneBus(audioCtx: AudioContext): { gain: GainNode; cleanup: () => void } {
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0, audioCtx.currentTime);
  master.connect(audioCtx.destination);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(390, audioCtx.currentTime);
  filter.Q.setValueAtTime(1.1, audioCtx.currentTime);
  filter.connect(master);

  const lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.09, audioCtx.currentTime);
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.setValueAtTime(130, audioCtx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  const osc1 = audioCtx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(110, audioCtx.currentTime);

  const osc2 = audioCtx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(164.81, audioCtx.currentTime);

  const osc3 = audioCtx.createOscillator();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(220.4, audioCtx.currentTime);

  const g1 = audioCtx.createGain();
  g1.gain.setValueAtTime(0.11, audioCtx.currentTime);
  const g2 = audioCtx.createGain();
  g2.gain.setValueAtTime(0.055, audioCtx.currentTime);
  const g3 = audioCtx.createGain();
  g3.gain.setValueAtTime(0.04, audioCtx.currentTime);

  osc1.connect(g1);
  osc2.connect(g2);
  osc3.connect(g3);
  g1.connect(filter);
  g2.connect(filter);
  g3.connect(filter);

  osc1.start();
  osc2.start();
  osc3.start();
  lfo.start();

  return {
    gain: master,
    cleanup: () => {
      osc1.stop();
      osc2.stop();
      osc3.stop();
      lfo.stop();
      master.disconnect();
    },
  };
}

export function setAmbientMode(mode: AmbientMode): void {
  if (mode === activeMode) return;
  const previous = activeBus;
  activeBus = null;
  activeMode = mode;

  if (mode === 'off') {
    fadeOutAndDispose(previous, ctx);
    return;
  }

  const audioCtx = getAudioContext();
  if (!audioCtx) {
    fadeOutAndDispose(previous, null);
    activeMode = 'off';
    return;
  }

  fadeOutAndDispose(previous, audioCtx);

  const next =
    mode === 'rain'
      ? buildRainBus(audioCtx)
      : mode === 'white'
        ? buildWhiteBus(audioCtx)
        : buildDroneBus(audioCtx);

  activeBus = next;
  const now = audioCtx.currentTime;
  next.gain.gain.setValueAtTime(0, now);
  next.gain.gain.linearRampToValueAtTime(1, now + FADE_SEC);
}

export function stopAmbient(): void {
  setAmbientMode('off');
}
