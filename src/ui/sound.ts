// Short synthesized cues (D-107). No audio files, no voice. Sound is off when masterVolume is 0.
import { SOUND } from '../game/content/config';

export type SoundCue = 'tap' | 'steam' | 'find' | 'purchase' | 'radiogram';

interface CueShape {
  readonly freqs: readonly number[];
  readonly type: OscillatorType;
  readonly noteSeconds: number;
  readonly gapSeconds: number;
}

export const CUES: Record<SoundCue, CueShape> = {
  tap: { freqs: [660], type: 'sine', noteSeconds: 0.06, gapSeconds: 0 },
  steam: { freqs: [880, 1174], type: 'sine', noteSeconds: 0.12, gapSeconds: 0.09 },
  find: { freqs: [784, 988, 1318], type: 'triangle', noteSeconds: 0.12, gapSeconds: 0.1 },
  purchase: { freqs: [523, 659, 784], type: 'triangle', noteSeconds: 0.14, gapSeconds: 0.12 },
  radiogram: { freqs: [440, 554], type: 'sine', noteSeconds: 0.2, gapSeconds: 0.18 },
};

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Plays one cue. Called from a user action, so browsers allow audio. Never throws. */
export function playCue(cue: SoundCue): void {
  const volume = SOUND.masterVolume;
  if (volume <= 0) return;
  const audio = audioContext();
  if (!audio) return;
  const { freqs, type, noteSeconds, gapSeconds } = CUES[cue];
  const t0 = audio.currentTime;
  freqs.forEach((freq, i) => {
    const start = t0 + i * gapSeconds;
    const end = start + noteSeconds;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  });
}
