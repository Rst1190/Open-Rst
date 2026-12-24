let ctx: AudioContext | null = null;
let enabled = true;

export const setSoundEnabled = (on: boolean) => {
  enabled = on;
};

const ensureCtx = (): AudioContext | null => {
  if (!enabled || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
};

const playTone = (freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.045, delay = 0) => {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
};

export const sfx = {
  click: () => playTone(520, 0.055, 'triangle', 0.028),
  confirm: () => {
    playTone(587.33, 0.09, 'sine', 0.036, 0);
    playTone(880, 0.14, 'sine', 0.032, 0.065);
  },
  trade: () => {
    playTone(523.25, 0.09, 'triangle', 0.032, 0);
    playTone(659.25, 0.1, 'triangle', 0.03, 0.06);
    playTone(783.99, 0.14, 'sine', 0.028, 0.12);
  },
  project: () => {
    playTone(440, 0.1, 'sine', 0.032, 0);
    playTone(554.37, 0.12, 'sine', 0.03, 0.07);
    playTone(659.25, 0.18, 'sine', 0.03, 0.14);
  },
  alert: () => {
    playTone(392, 0.14, 'triangle', 0.04, 0);
    playTone(311.13, 0.2, 'triangle', 0.035, 0.11);
  },
  war: () => {
    playTone(146.83, 0.36, 'sawtooth', 0.032, 0);
    playTone(130.81, 0.44, 'sawtooth', 0.028, 0.18);
  },
  peace: () => {
    playTone(392, 0.16, 'sine', 0.032, 0);
    playTone(493.88, 0.18, 'sine', 0.03, 0.09);
    playTone(587.33, 0.28, 'sine', 0.028, 0.18);
  },
};
