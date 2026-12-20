import { SoundCueName } from './sound-config';

const SOUND_COOLDOWNS: Partial<Record<SoundCueName, number>> = {
  ballBounce: 0.1,
  wallHit: 0.1,
  playerMove: 0.15,
  totemHit: 0.3,
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private _volume = 0.8;
  private lastPlayed = new Map<SoundCueName, number>();

  init(): void {
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this._volume;

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.7;

    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.3;

    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createReverbIR(1.8, 3.0);

    this.dryGain.connect(this.masterGain);
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  private createReverbIR(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return buffer;
  }

  resume(): void {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  set volume(v: number) {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.masterGain) {
      this.masterGain.gain.value = this._volume;
    }
  }

  get volume(): number {
    return this._volume;
  }

  private output(pan: number): { dry: StereoPannerNode; wet: StereoPannerNode } {
    const ctx = this.ctx!;
    const dryPanner = ctx.createStereoPanner();
    const wetPanner = ctx.createStereoPanner();
    dryPanner.pan.value = Math.max(-1, Math.min(1, pan));
    wetPanner.pan.value = Math.max(-1, Math.min(1, pan));
    dryPanner.connect(this.dryGain!);
    wetPanner.connect(this.reverbNode!);
    return { dry: dryPanner, wet: wetPanner };
  }

  private playSimple(freq: number, type: OscillatorType, vol: number, duration: number, pan: number): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;

    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    gainVal: number,
    duration: number,
    attack: number,
    pan: number,
    detune = 0,
    filterFreq = 0,
  ): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const { dry, wet } = this.output(pan);

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    if (filterFreq > 0) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.5;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dry);
    gain.connect(wet);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playNoise(
    duration: number,
    gainVal: number,
    attack: number,
    pan: number,
    filterFreq: number,
    filterQ = 2,
  ): void {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const { dry, wet } = this.output(pan);

    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    source.start(now);
    source.stop(now + duration + 0.05);
  }

  play(name: SoundCueName, pan = 0): void {
    if (!this.ctx || !this.masterGain) return;

    const cooldown = SOUND_COOLDOWNS[name];
    if (cooldown) {
      const now = performance.now() / 1000;
      const last = this.lastPlayed.get(name) || 0;
      if (now - last < cooldown) return;
      this.lastPlayed.set(name, now);
    }

    switch (name) {
      case 'ballBounce':
        this.playSimple(300, 'sine', 0.5, 0.15, pan);
        this.playSimple(600, 'sine', 0.2, 0.1, pan);
        break;

      case 'wallHit':
        this.playSimple(150, 'triangle', 0.5, 0.2, pan);
        this.playSimple(80, 'sine', 0.4, 0.25, pan);
        break;

      case 'totemHit':
        this.playTone(440, 'sine', 0.35, 0.5, 0.01, pan);
        this.playTone(880, 'sine', 0.15, 0.4, 0.01, pan);
        this.playTone(660, 'triangle', 0.1, 0.35, 0.01, pan, 5);
        this.playNoise(0.15, 0.12, 0.005, pan, 2000, 4);
        break;

      case 'playerMove':
        this.playSimple(90, 'sine', 0.08, 0.06, pan);
        break;

      case 'possession':
        this.playSimple(392, 'sine', 0.3, 0.15, pan);
        this.playSimple(523, 'sine', 0.2, 0.12, pan);
        break;

      case 'matchStart':
        this.playTone(523, 'sine', 0.3, 0.6, 0.01, pan);
        this.playTone(659, 'sine', 0.25, 0.5, 0.01, pan, 3);
        this.playTone(784, 'sine', 0.2, 0.4, 0.01, pan, -3);
        break;

      case 'periodEnd':
        this.playTone(440, 'triangle', 0.3, 0.6, 0.01, pan);
        this.playTone(330, 'sine', 0.25, 0.7, 0.02, pan);
        this.playTone(220, 'sine', 0.2, 0.8, 0.03, pan);
        break;

      case 'goal':
        this.playGoalFanfare(pan);
        break;
    }
  }

  playGoalFanfare(pan = 0): void {
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const chords = [
      { notes: [523, 659, 784], time: 0 },
      { notes: [587, 740, 880], time: 0.15 },
      { notes: [659, 831, 988], time: 0.3 },
      { notes: [784, 988, 1175], time: 0.45 },
    ];

    for (const chord of chords) {
      for (const freq of chord.notes) {
        const { dry, wet } = this.output(pan);
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = freq;
        osc2.detune.value = 7;

        const gain = ctx.createGain();
        const start = now + chord.time;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.2, start + 0.015);
        gain.gain.setValueAtTime(0.18, start + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(dry);
        gain.connect(wet);

        osc.start(start);
        osc.stop(start + 0.55);
        osc2.start(start);
        osc2.stop(start + 0.55);
      }
    }

    this.playNoise(0.08, 0.1, 0.005, pan, 6000, 1);
  }
}
