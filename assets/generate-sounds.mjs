import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(
  'C:/Users/Hi/.gemini/antigravity/scratch/xuong-che-tao-ti-hon/frontend/assets/sounds'
);
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 22050;

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2; // 16-bit mono PCM
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buf.writeUInt16LE(2, 32); // Block align
  buf.writeUInt16LE(16, 34); // Bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function synthSegment(fStart, fEnd, durationSec, wave = 'sine', volume = 0.45) {
  const len = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len;
    const freq = fStart * Math.pow(fEnd / fStart, t);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    let raw = Math.sin(phase);
    if (wave === 'triangle') {
      raw = (2 / Math.PI) * Math.asin(Math.sin(phase));
    } else if (wave === 'square') {
      raw = Math.sin(phase) >= 0 ? 0.6 : -0.6;
    }
    const env = Math.min(1, i / (SAMPLE_RATE * 0.008)) * (1 - t);
    out[i] = raw * env * volume;
  }
  return out;
}

function concatSegments(segs) {
  const total = segs.reduce((s, a) => s + a.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const a of segs) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

const SOUNDS = {
  tap: synthSegment(520, 660, 0.08, 'sine', 0.4),
  draw: synthSegment(380, 540, 0.09, 'triangle', 0.42),
  star: concatSegments([
    synthSegment(660, 880, 0.09, 'sine', 0.45),
    synthSegment(880, 1320, 0.14, 'sine', 0.48),
  ]),
  bounce: synthSegment(220, 740, 0.22, 'triangle', 0.52),
  win: concatSegments([
    synthSegment(523.25, 523.25, 0.11, 'triangle', 0.46),
    synthSegment(659.25, 659.25, 0.11, 'triangle', 0.46),
    synthSegment(783.99, 783.99, 0.13, 'triangle', 0.48),
    synthSegment(1046.5, 1046.5, 0.26, 'sine', 0.52),
  ]),
  retry: concatSegments([
    synthSegment(340, 220, 0.16, 'sine', 0.42),
    synthSegment(260, 310, 0.14, 'sine', 0.36),
  ]),
  unlock: concatSegments([
    synthSegment(587.33, 880, 0.11, 'sine', 0.45),
    synthSegment(880, 1174.66, 0.2, 'triangle', 0.5),
  ]),
  zap: synthSegment(260, 110, 0.16, 'square', 0.35),
  note_0: synthSegment(261.63, 261.63, 0.26, 'triangle', 0.5), // C4
  note_1: synthSegment(329.63, 329.63, 0.26, 'triangle', 0.5), // E4
  note_2: synthSegment(392.0, 392.0, 0.26, 'triangle', 0.5), // G4
  note_3: synthSegment(523.25, 523.25, 0.26, 'triangle', 0.5), // C5
  // Cheerful 6.4s looping marimba BGM in C major
  bgm: concatSegments(
    [
      523.25, 659.25, 783.99, 659.25,
      880.0, 783.99, 659.25, 587.33,
      523.25, 659.25, 783.99, 1046.5,
      880.0, 783.99, 659.25, 523.25,
    ].map((f) => synthSegment(f, f, 0.36, 'sine', 0.22))
  ),
};

for (const [name, samples] of Object.entries(SOUNDS)) {
  writeWav(path.join(OUT_DIR, `${name}.wav`), samples);
}

console.log(`Generated ${Object.keys(SOUNDS).length} WAV files in ${OUT_DIR}`);
