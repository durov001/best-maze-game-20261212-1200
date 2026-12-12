// Sound, synthesized live: leaf rustle, seal pops, seed chimes, shear snips
// and a gate fanfare. No audio files, nothing to load, muted with M.

export class HedgeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  tone(freq, dur, type, gain, slideTo) {
    if (this.muted || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  rustle(dur, gain, lowpass) {
    if (this.muted || !this.ensure()) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
  }

  step() { this.rustle(0.09, 0.10, 900); }
  bump() { this.tone(90, 0.12, 'sine', 0.16, 60); this.rustle(0.08, 0.08, 500); }
  seal() {
    this.rustle(0.22, 0.16, 1400);
    this.tone(210, 0.16, 'triangle', 0.10, 340);
  }
  seed() {
    this.tone(880, 0.18, 'sine', 0.14);
    setTimeout(() => this.tone(1318, 0.26, 'sine', 0.12), 70);
  }
  snip() {
    this.rustle(0.06, 0.20, 4200);
    this.tone(1500, 0.07, 'square', 0.05, 700);
  }
  flare() { this.rustle(0.5, 0.12, 2400); this.tone(520, 0.45, 'sine', 0.06, 1040); }
  ping() { this.tone(1568, 0.3, 'sine', 0.10); }
  deadend() { this.tone(196, 0.3, 'triangle', 0.12, 147); }
  trapped() {
    this.tone(147, 0.7, 'triangle', 0.16, 98);
    this.rustle(0.6, 0.14, 600);
  }
  feat() {
    this.tone(659, 0.16, 'triangle', 0.10);
    setTimeout(() => this.tone(988, 0.22, 'triangle', 0.10), 90);
  }
  win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.42, 'triangle', 0.13), i * 110);
    });
    this.rustle(0.8, 0.06, 3000);
  }
}
