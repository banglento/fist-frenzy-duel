// Procedural WebAudio: every sound is synthesized, no audio files. A tiny step-sequenced
// backing groove (bass + hats + a sparse lead) starts on the first user gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._musicTimer = null;
    this._step = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this._startMusic();
    } catch { /* headless or blocked: the game stays silent, never crashes */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _noiseBuffer(seconds = 0.3) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, type = 'lowpass') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(dur + 0.05);
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  play(kind) {
    if (!this.ctx) return;
    switch (kind) {
      case 'punch': this._tone(160, 0.09, 'sine', 0.5, 60); this._noise(0.08, 0.35, 900); break;
      case 'kick': this._tone(110, 0.13, 'sine', 0.6, 45); this._noise(0.12, 0.4, 600); break;
      case 'block': this._tone(1200, 0.06, 'square', 0.12, 900); this._noise(0.05, 0.15, 4000, 'highpass'); break;
      case 'whiff': this._noise(0.09, 0.12, 1800, 'bandpass'); break;
      case 'jump': this._noise(0.16, 0.1, 1200, 'bandpass'); break;
      case 'special': this._tone(220, 0.35, 'sawtooth', 0.3, 880); this._noise(0.3, 0.2, 2500, 'highpass'); break;
      case 'ko': this._tone(70, 0.7, 'sine', 0.8, 28); this._noise(0.6, 0.5, 300); break;
      case 'bell': this._tone(1244, 0.5, 'sine', 0.35); this._tone(1866, 0.4, 'sine', 0.15); break;
      case 'round': this._tone(880, 0.18, 'square', 0.18); this._tone(1320, 0.3, 'square', 0.18); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._tone(f, 0.25, 'triangle', 0.3), i * 110)); break;
      default: break;
    }
  }

  _startMusic() {
    if (this._musicTimer || !this.ctx) return;
    // 132 BPM groove: Am – F – C – G roots, off-beat hats, sparse lead stabs.
    const roots = [55, 43.65, 65.41, 49];
    const lead = [220, 261.6, 329.6, 392, 440, 329.6, 261.6, 196];
    this._musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) { this._step++; return; }
      const s = this._step % 32;
      const bar = Math.floor(s / 8) % 4;
      if (s % 8 === 0) this._tone(roots[bar], 0.5, 'triangle', 0.28, roots[bar] * 0.98);
      if (s % 4 === 2) this._tone(roots[bar] * 2, 0.12, 'triangle', 0.1);
      if (s % 2 === 1) this._noise(0.03, 0.06, 8000, 'highpass');
      if (s % 8 === 4) this._tone(roots[bar] * 4, 0.2, 'sine', 0.08);
      if ([3, 11, 19, 27].includes(s)) this._tone(lead[(s * 5 + bar) % lead.length], 0.16, 'square', 0.05);
      this._step++;
    }, 113); // ~132 BPM sixteenth notes
  }
}
