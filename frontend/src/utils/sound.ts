import { Platform } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

export type SoundEffectName =
  | 'tap'
  | 'draw'
  | 'star'
  | 'bounce'
  | 'win'
  | 'retry'
  | 'unlock'
  | 'zap';

type NativeSoundKey = SoundEffectName | 'note_0' | 'note_1' | 'note_2' | 'note_3' | 'bgm';

const NATIVE_SOUND_SOURCES: Record<NativeSoundKey, number> = {
  tap: require('../../assets/sounds/tap.wav'),
  draw: require('../../assets/sounds/draw.wav'),
  star: require('../../assets/sounds/star.wav'),
  bounce: require('../../assets/sounds/bounce.wav'),
  win: require('../../assets/sounds/win.wav'),
  retry: require('../../assets/sounds/retry.wav'),
  unlock: require('../../assets/sounds/unlock.wav'),
  zap: require('../../assets/sounds/zap.wav'),
  note_0: require('../../assets/sounds/note_0.wav'),
  note_1: require('../../assets/sounds/note_1.wav'),
  note_2: require('../../assets/sounds/note_2.wav'),
  note_3: require('../../assets/sounds/note_3.wav'),
  bgm: require('../../assets/sounds/bgm.wav'),
};

const nativePlayerCache: Partial<Record<NativeSoundKey, AudioPlayer>> = {};

function playNativeWav(key: NativeSoundKey): void {
  try {
    let player = nativePlayerCache[key];
    if (!player) {
      player = createAudioPlayer(NATIVE_SOUND_SOURCES[key]);
      nativePlayerCache[key] = player;
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Ignore native audio playback errors on unsupported emulators
  }
}

type WebAudioCtx = {
  currentTime: number;
  state: string;
  resume: () => Promise<void>;
  destination: unknown;
  createOscillator: () => {
    type: string;
    frequency: {
      setValueAtTime: (v: number, t: number) => void;
      exponentialRampToValueAtTime: (v: number, t: number) => void;
    };
    connect: (node: unknown) => void;
    start: (t?: number) => void;
    stop: (t?: number) => void;
  };
  createGain: () => {
    gain: {
      setValueAtTime: (v: number, t: number) => void;
      exponentialRampToValueAtTime: (v: number, t: number) => void;
    };
    connect: (node: unknown) => void;
  };
  createBuffer: (channels: number, length: number, sampleRate: number) => unknown;
  createBufferSource: () => {
    buffer: unknown;
    connect: (node: unknown) => void;
    start: (t?: number) => void;
  };
};

let audioCtx: WebAudioCtx | null = null;
let iosUnlockRegistered = false;

function ensureWebAudioContext(): WebAudioCtx | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      (
        window as unknown as {
          AudioContext?: new () => WebAudioCtx;
          webkitAudioContext?: new () => WebAudioCtx;
        }
      ).AudioContext ??
      (window as unknown as { webkitAudioContext?: new () => WebAudioCtx }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

/**
 * Unlocks Web Audio on iOS Safari synchronously inside the very first
 * native touchstart / pointerdown / click gesture.
 */
function unlockIosSafariAudio(): void {
  const ctx = ensureWebAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const silentBuffer = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = silentBuffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore unlock errors
  }
}

function registerIosAudioUnlock(): void {
  if (iosUnlockRegistered || Platform.OS !== 'web' || typeof window === 'undefined') return;
  iosUnlockRegistered = true;
  const handler = () => {
    unlockIosSafariAudio();
  };
  window.addEventListener('touchstart', handler, { passive: true });
  window.addEventListener('touchend', handler, { passive: true });
  window.addEventListener('pointerdown', handler, { passive: true });
  window.addEventListener('click', handler, { passive: true });
}

registerIosAudioUnlock();

function getWebAudioContext(): WebAudioCtx | null {
  const ctx = ensureWebAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  return ctx;
}

function playTone(
  ctx: WebAudioCtx,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  delaySec: number,
  wave: 'sine' | 'triangle' | 'square' = 'sine',
  volume = 0.14
): void {
  const schedule = () => {
    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + durationSec);

    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(schedule).catch(() => {});
  } else {
    schedule();
  }
}

/**
 * Plays cheerful, child-friendly cartoon sound effects on both
 * Android/iOS (bundled WAV via expo-audio) and Web (Web Audio API).
 */
export function playSound(enabled: boolean, name: SoundEffectName): void {
  if (!enabled) return;

  if (Platform.OS !== 'web') {
    playNativeWav(name);
    return;
  }

  const ctx = getWebAudioContext();
  if (!ctx) return;

  try {
    switch (name) {
      case 'tap':
        playTone(ctx, 520, 660, 0.07, 0, 'sine', 0.1);
        break;
      case 'draw':
        playTone(ctx, 380, 540, 0.08, 0, 'triangle', 0.11);
        break;
      case 'star':
        playTone(ctx, 660, 880, 0.1, 0, 'sine', 0.14);
        playTone(ctx, 880, 1320, 0.14, 0.07, 'sine', 0.14);
        break;
      case 'bounce':
        playTone(ctx, 220, 740, 0.22, 0, 'triangle', 0.18);
        break;
      case 'win':
        playTone(ctx, 523.25, 523.25, 0.12, 0, 'triangle', 0.16);
        playTone(ctx, 659.25, 659.25, 0.12, 0.11, 'triangle', 0.16);
        playTone(ctx, 783.99, 783.99, 0.14, 0.22, 'triangle', 0.16);
        playTone(ctx, 1046.5, 1046.5, 0.28, 0.34, 'sine', 0.18);
        break;
      case 'retry':
        playTone(ctx, 340, 220, 0.18, 0, 'sine', 0.12);
        playTone(ctx, 260, 310, 0.14, 0.15, 'sine', 0.1);
        break;
      case 'unlock':
        playTone(ctx, 587.33, 880, 0.12, 0, 'sine', 0.14);
        playTone(ctx, 880, 1174.66, 0.2, 0.1, 'triangle', 0.16);
        break;
      case 'zap':
        playTone(ctx, 260, 110, 0.16, 0, 'square', 0.09);
        break;
    }
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

const SIMON_NOTES = [261.63, 329.63, 392.0, 523.25]; // C4, E4, G4, C5

/** Plays a clear musical note for Simon Memory pads (0..3) on Native and Web. */
export function playMusicNote(enabled: boolean, padIndex: number): void {
  if (!enabled) return;
  const idx = ((padIndex % 4) + 4) % 4;

  if (Platform.OS !== 'web') {
    playNativeWav(`note_${idx}` as NativeSoundKey);
    return;
  }

  const ctx = getWebAudioContext();
  if (!ctx) return;
  const freq = SIMON_NOTES[idx];
  try {
    playTone(ctx, freq, freq, 0.28, 0, 'triangle', 0.18);
  } catch {
    // Ignore audio errors
  }
}

// ===== Gentle Looping Background Music (BGM) =====
const BGM_MELODY = [
  523.25, 659.25, 783.99, 659.25,
  880.0, 783.99, 659.25, 587.33,
  523.25, 659.25, 783.99, 1046.5,
  880.0, 783.99, 659.25, 523.25,
];

let bgmTimer: ReturnType<typeof setInterval> | null = null;
let bgmStep = 0;
let bgmDesired = false;
let nativeBgmPlayer: AudioPlayer | null = null;

function tickWebBgm(): void {
  if (!bgmDesired) return;
  const ctx = ensureWebAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  const freq = BGM_MELODY[bgmStep % BGM_MELODY.length];
  bgmStep += 1;
  try {
    playTone(ctx, freq, freq, 0.28, 0, 'sine', 0.045);
  } catch {
    // Ignore BGM tick errors
  }
}

export function setBackgroundMusic(active: boolean): void {
  bgmDesired = active;

  if (Platform.OS !== 'web') {
    try {
      if (active) {
        if (!nativeBgmPlayer) {
          nativeBgmPlayer = createAudioPlayer(NATIVE_SOUND_SOURCES.bgm);
          nativeBgmPlayer.loop = true;
          nativeBgmPlayer.volume = 0.25;
        }
        nativeBgmPlayer.play();
      } else if (nativeBgmPlayer) {
        nativeBgmPlayer.pause();
      }
    } catch {
      // Ignore native BGM errors
    }
    return;
  }

  if (active) {
    if (!bgmTimer) {
      bgmTimer = setInterval(tickWebBgm, 380);
    }
  } else if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}
