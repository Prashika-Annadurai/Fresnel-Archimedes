/**
 * Procedural Web Audio API coastal ambience:
 * - Rolling ocean surf (low-pass filtered noise with slow wave LFO)
 * - Dynamic coastal wind (bandpass noise modulated by wind gust strength)
 * - Subtle water delivery & alert cues
 */
export class CoastalAmbience {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.muted = false;
    this.initialized = false;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.35;
      this.masterGain.connect(this.ctx.destination);

      const noiseBuffer = this._createNoiseBuffer(3);

      // 1. Ocean surf loop
      const surfSource = this.ctx.createBufferSource();
      surfSource.buffer = noiseBuffer;
      surfSource.loop = true;

      const surfFilter = this.ctx.createBiquadFilter();
      surfFilter.type = 'lowpass';
      surfFilter.frequency.value = 340;

      const surfGain = this.ctx.createGain();
      surfGain.gain.value = 0.22;

      const waveLfo = this.ctx.createOscillator();
      waveLfo.frequency.value = 0.14;
      const waveLfoGain = this.ctx.createGain();
      waveLfoGain.gain.value = 0.12;
      waveLfo.connect(waveLfoGain);
      waveLfoGain.connect(surfGain.gain);

      surfSource.connect(surfFilter);
      surfFilter.connect(surfGain);
      surfGain.connect(this.masterGain);

      surfSource.start();
      waveLfo.start();

      // 2. Dynamic coastal wind loop
      const windSource = this.ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 420;
      this.windFilter.Q.value = 1.6;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.03;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);

      windSource.start();
      this.initialized = true;
    } catch {
      // AudioContext unavailable or blocked
    }
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brown/pink-ish smoothing for natural surf & wind
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    return buffer;
  }

  update(windStrength, maxWindStrength) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const ratio = Math.max(0, Math.min(1, windStrength / Math.max(1, maxWindStrength)));
    const now = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0.02 + ratio * 0.22, now, 0.15);
    this.windFilter.frequency.setTargetAtTime(360 + ratio * 520, now, 0.15);
  }

  playWaterChime() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.16);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }
}
