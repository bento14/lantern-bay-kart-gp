// Synthesized sound: no audio files, everything is WebAudio oscillators
// and filtered noise. Engine hum tracks player speed, countdown beeps,
// pickup chimes, boost whoosh, spin wobble and a finish fanfare. Created
// lazily on first user gesture; M mutes.

export class KartAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensureStarted() {
    if (this.context || typeof window === 'undefined') return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.engineOsc = this.context.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.context.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.context.destination);
    this.engineOsc.start();
  }

  setEngine(speedRatio, boosting) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime;
    this.engineOsc.frequency.setTargetAtTime(62 + speedRatio * 168 + (boosting ? 42 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.016 + speedRatio * 0.03, t, 0.09);
  }

  silenceEngine() {
    if (!this.context) return;
    this.engineGain.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.silenceEngine();
    return this.muted;
  }

  tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  playEvent(event) {
    if (!this.context || this.muted) return;
    switch (event) {
      case 'count-beep': this.tone(440, 0.16, 'square', 0.08); break;
      case 'go': this.tone(880, 0.42, 'square', 0.11); break;
      case 'coin': this.tone(1320, 0.09, 'sine', 0.07, 1760); break;
      case 'item-pickup': this.tone(660, 0.1, 'triangle', 0.1); this.tone(990, 0.14, 'triangle', 0.1, null, 0.08); break;
      case 'boost': case 'pad-boost': case 'mini-turbo': this.tone(220, 0.4, 'sawtooth', 0.09, 880); break;
      case 'mini-turbo-big': this.tone(220, 0.55, 'sawtooth', 0.11, 1320); break;
      case 'drift-start': this.tone(180, 0.2, 'sawtooth', 0.04, 320); break;
      case 'player-hit': this.tone(520, 0.5, 'triangle', 0.13, 110); break;
      case 'rival-hit': this.tone(392, 0.25, 'triangle', 0.06, 196); break;
      case 'bump': this.tone(120, 0.12, 'square', 0.07, 70); break;
      case 'seeker-fire': this.tone(1560, 0.3, 'sine', 0.08, 780); break;
      case 'shield-up': this.tone(523, 0.2, 'sine', 0.09, 784); break;
      case 'magnet-up': this.tone(784, 0.24, 'sine', 0.09, 1175); break;
      case 'ink-drop': this.tone(300, 0.18, 'sine', 0.07, 150); break;
      case 'lap': this.tone(784, 0.14, 'triangle', 0.1); this.tone(1046, 0.2, 'triangle', 0.1, null, 0.12); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.12, null, i * 0.14)); break;
      case 'finish': [392, 523, 659].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.1, null, i * 0.14)); break;
      default: break;
    }
  }
}
