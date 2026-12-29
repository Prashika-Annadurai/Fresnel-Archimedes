/**
 * Procedural Web Audio API sound engine for coastal ambience,
 * screw-pump rotation, water movements, wind gusts, and mute controls.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;

    this.muted = this._loadMuted();
    this.initialized = false;

    // Continuous ambience & dynamic loops
    this.oceanGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.pumpOsc = null;
    this.pumpGain = null;
  }

  _loadMuted() {
    try {
      return localStorage.getItem('fresnel_muted') === 'true';
    } catch {
      return false;
    }
  }

  _saveMuted() {
    try {
      localStorage.setItem('fresnel_muted', String(this.muted));
    } catch {
      // Ignore storage restrictions
    }
  }

  /**
   * Initializes AudioContext on the first user gesture and starts coastal ambience.
   */
  unlock() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.75;
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(3);
    this._setupCoastalAmbience();
    this._setupWindLoop();
    this._setupPumpLoop();

    this.initialized = true;
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Smooth brown-ish noise for natural ocean surf & coastal wind
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  _setupCoastalAmbience() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0.14;

    // Gentle wave-swell LFO modulating ocean surf volume
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain);
    lfoGain.connect(this.oceanGain.gain);

    src.connect(filter);
    filter.connect(this.oceanGain);
    this.oceanGain.connect(this.masterGain);

    src.start();
    lfo.start();
  }

  _setupWindLoop() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 360;
    this.windFilter.Q.value = 2.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;

    src.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    src.start();
  }

  _setupPumpLoop() {
    this.pumpOsc = this.ctx.createOscillator();
    this.pumpOsc.type = 'triangle';
    this.pumpOsc.frequency.value = 68;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this.pumpGain = this.ctx.createGain();
    this.pumpGain.gain.value = 0;

    this.pumpOsc.connect(filter);
    filter.connect(this.pumpGain);
    this.pumpGain.connect(this.masterGain);

    this.pumpOsc.start();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._saveMuted();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.75,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  toggleMute() {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  /**
   * Updates continuous wind gust and screw-pump rotation audio smoothly.
   */
  updateContinuous({ windRatio = 0, maxPumpSpeed = 0 } = {}) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.windGain && this.windFilter) {
      const targetWindGain = Math.min(0.28, windRatio * 0.26);
      const targetFreq = 300 + windRatio * 460;
      this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.12);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    }

    if (this.pumpGain && this.pumpOsc) {
      const clamped = Math.min(1, maxPumpSpeed / 9);
      const targetPumpGain = clamped > 0.04 ? 0.02 + clamped * 0.07 : 0;
      const targetFreq = 58 + clamped * 52;
      this.pumpGain.gain.setTargetAtTime(targetPumpGain, now, 0.08);
      this.pumpOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }
  }

  /**
   * Plays a crisp aquatic splash when water enters a cistern or falls overboard.
   */
  playWaterSplash(intensity = 1) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Short filtered noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.26);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * intensity, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.3);

    // Subtle water droplet pop
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
    oscGain.gain.setValueAtTime(0.07 * intensity, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /**
   * Plays a warm ascending chime when water transfers between screw-pump nodes.
   */
  playTransferChime() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const freqs = [523.25, 659.25];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}
