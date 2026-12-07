let ctx: AudioContext | null = null;
let enabled = false;

export function setSoundEnabled(v: boolean): void {
  enabled = v;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = W.AudioContext ?? W.webkitAudioContext;
    if (!Ctor) return null;
    ctx = ctx ?? new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, slideTo?: number): void {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** Golpe seco de sello. */
  stamp: () => {
    tone(140, 0.12, 'triangle', 0.12, 0, 60);
    tone(900, 0.04, 'square', 0.025);
  },
  ok: () => {
    tone(660, 0.09, 'sine', 0.06);
    tone(880, 0.12, 'sine', 0.05, 0.07);
  },
  combo: (n: number) => tone(520 + n * 90, 0.1, 'sine', 0.05),
  bad: () => tone(200, 0.18, 'sawtooth', 0.035, 0, 140),
  tick: () => tone(1200, 0.03, 'sine', 0.02),
};
