// Synthesised WebAudio only — no audio files, no network. Everything is a
// short oscillator/noise burst, created lazily on the first user gesture.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch { /* audio stays off */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol = 0.15, filterFreq = 1200, when = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t0);
  }

  click() { this._tone(660, 0.06, 'triangle', 0.08); }
  kick() { this._noise(0.09, 0.2, 300); this._tone(110, 0.08, 'sine', 0.14); }
  pass() { this._tone(440, 0.05, 'triangle', 0.07); }
  whistle(times = 1) {
    for (let i = 0; i < times; i++) this._tone(2350, 0.28, 'square', 0.05, i * 0.34);
  }
  // Crowd swell after a goal: rising noise plus a happy little arpeggio.
  cheer() {
    this._noise(1.4, 0.22, 900);
    this._noise(1.4, 0.12, 2400, 0.1);
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.08, 0.05 + i * 0.09));
  }
  // Short sad slide when the away side scores.
  groan() {
    this._noise(0.9, 0.12, 500);
    this._tone(330, 0.5, 'sawtooth', 0.04);
  }
}
