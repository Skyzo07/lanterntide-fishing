// Lanterntide sound: every noise is synthesised with WebAudio, no audio files.
// A soft wave bed runs under short cues for casting, bites, reels and coins.

export class PierAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.waveGain = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // brown-ish wash
      data[i] = last * 1.6;
    }
    return buffer;
  }

  startWaves() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.waveGain = this.ctx.createGain();
    this.waveGain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(this.waveGain.gain);
    src.connect(filter).connect(this.waveGain).connect(this.master);
    src.start();
    lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseHit(dur, filterFreq, vol = 0.2, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(Math.max(0.1, dur));
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  cast()   { this.noiseHit(0.45, 1400, 0.10); this.tone(520, 0.35, 'sine', 0.04, 190); }
  plop()   { this.tone(340, 0.16, 'sine', 0.18, 90); this.noiseHit(0.18, 700, 0.12, 'lowpass'); }
  nibble() { this.tone(880, 0.07, 'triangle', 0.07); }
  bite()   { this.tone(1175, 0.12, 'triangle', 0.2); this.tone(1568, 0.18, 'triangle', 0.18, null, 0.09); }
  hook()   { this.noiseHit(0.2, 2200, 0.16); this.tone(220, 0.22, 'sawtooth', 0.06, 440); }
  reelTick(tension) { this.tone(1500 + tension * 14, 0.03, 'square', 0.025); }
  splash(big = false) { this.noiseHit(big ? 0.55 : 0.3, big ? 500 : 800, big ? 0.28 : 0.16, 'lowpass'); }
  snap()   { this.tone(1900, 0.1, 'square', 0.14, 300); this.noiseHit(0.25, 2600, 0.14, 'highpass'); }
  escape() { this.tone(620, 0.4, 'sine', 0.12, 240); this.splash(false); }
  coin()   { this.tone(1319, 0.09, 'triangle', 0.14); this.tone(1760, 0.16, 'triangle', 0.14, null, 0.07); }
  buy()    { this.coin(); this.tone(988, 0.2, 'triangle', 0.12, null, 0.14); }
  denied() { this.tone(196, 0.18, 'square', 0.08); this.tone(165, 0.22, 'square', 0.08, null, 0.12); }
  catchFanfare(rare) {
    const base = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    base.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.15, null, i * 0.1));
    this.splash(true);
  }
  dayBell() { this.tone(784, 0.8, 'sine', 0.16); this.tone(392, 1.1, 'sine', 0.1, null, 0.05); }
}
