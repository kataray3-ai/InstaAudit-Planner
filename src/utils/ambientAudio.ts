export type AmbientPresetId = 'sunset-lofi' | 'magenta-chill' | 'midnight-focus';

export interface AmbientPreset {
  id: AmbientPresetId;
  label: string;
  bpmLabel: string;
  chords: number[][];
  stepMs: number;
}

export const AMBIENT_PRESETS: AmbientPreset[] = [
  {
    id: 'sunset-lofi',
    label: 'Sunset Lo-Fi',
    bpmLabel: '76 BPM · Warm Rhodes Pad',
    stepMs: 3200,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7sus
    ],
  },
  {
    id: 'magenta-chill',
    label: 'Magenta Glow',
    bpmLabel: '84 BPM · Dreamy Synth',
    stepMs: 2800,
    chords: [
      [293.66, 349.23, 440.0, 523.25], // Dm9-ish
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [220.0, 277.18, 329.63, 415.3], // Amaj7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
    ],
  },
  {
    id: 'midnight-focus',
    label: 'Midnight Studio',
    bpmLabel: '68 BPM · Deep Ambient',
    stepMs: 3800,
    chords: [
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [146.83, 174.61, 220.0, 261.63], // Dm7
    ],
  },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private volume = 0.28;
  private preset: AmbientPreset = AMBIENT_PRESETS[0];
  private playing = false;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 920;
      this.filter.Q.value = 0.7;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.25;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  private playChord(freqs: number[], durationSec: number) {
    if (!this.ctx || !this.filter) return;
    const now = this.ctx.currentTime;

    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(i % 2 === 0 ? -4 : 4, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16 / freqs.length, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.4);

      osc.connect(gain);
      gain.connect(this.filter);

      osc.start(now);
      osc.stop(now + durationSec + 0.5);
    });
  }

  private scheduleLoop() {
    if (!this.playing) return;
    const chord = this.preset.chords[this.stepIdx % this.preset.chords.length];
    this.playChord(chord, this.preset.stepMs / 1000);
    this.stepIdx++;
    this.timer = window.setTimeout(() => this.scheduleLoop(), this.preset.stepMs);
  }

  public async start(presetId?: AmbientPresetId) {
    if (presetId) {
      this.preset = AMBIENT_PRESETS.find((p) => p.id === presetId) ?? this.preset;
    }
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.stopTimerOnly();
    this.playing = true;
    this.scheduleLoop();
  }

  private stopTimerOnly() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  public stop() {
    this.playing = false;
    this.stopTimerOnly();
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.25, this.ctx.currentTime, 0.08);
    }
  }

  public setPreset(presetId: AmbientPresetId) {
    const found = AMBIENT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    this.preset = found;
    this.stepIdx = 0;
    if (this.playing) {
      this.stopTimerOnly();
      this.scheduleLoop();
    }
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
