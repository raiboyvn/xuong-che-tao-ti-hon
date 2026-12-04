import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MascotStyle } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playMusicNote, playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  mascotStyle: MascotStyle;
  bestRound: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onProgress: (roundCleared: number, starsEarned: number) => void;
  onBack: () => void;
}

type SimonPhase = 'idle' | 'watching' | 'playing' | 'celebrating' | 'missed';

const PADS = [
  { id: 0, label: 'ĐÔ', emoji: '🔴', color: '#EF4444', litColor: '#FCA5A5' },
  { id: 1, label: 'MI', emoji: '🔵', color: '#3B82F6', litColor: '#93C5FD' },
  { id: 2, label: 'SOL', emoji: '🟡', color: '#F59E0B', litColor: '#FDE047' },
  { id: 3, label: 'ĐỐ', emoji: '🟢', color: '#22C55E', litColor: '#86EFAC' },
];

export function computeSimonStars(roundCleared: number): number {
  if (roundCleared >= 6) return 3;
  if (roundCleared >= 4) return 2;
  if (roundCleared >= 2) return 1;
  return 0;
}

export const SimonMemoryStage: React.FC<Props> = ({
  mascotStyle,
  bestRound,
  hapticsEnabled,
  soundEnabled,
  onProgress,
  onBack,
}) => {
  const [phase, setPhase] = useState<SimonPhase>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState<number>(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [round, setRound] = useState<number>(0);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = () => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const playSequence = (seq: number[]) => {
    clearAllTimers();
    setPhase('watching');
    setLitPad(null);
    setInputIndex(0);

    const stepMs = Math.max(430, 680 - seq.length * 25);

    seq.forEach((padId, idx) => {
      const onTimer = setTimeout(() => {
        setLitPad(padId);
        playMusicNote(soundEnabled, padId);
        triggerHaptic(hapticsEnabled, 'light');
      }, 450 + idx * stepMs);

      const offTimer = setTimeout(() => {
        setLitPad(null);
      }, 450 + idx * stepMs + Math.round(stepMs * 0.58));

      timersRef.current.push(onTimer, offTimer);
    });

    const readyTimer = setTimeout(() => {
      setLitPad(null);
      setPhase('playing');
    }, 520 + seq.length * stepMs);

    timersRef.current.push(readyTimer);
  };

  const startNewGame = () => {
    const first = Math.floor(Math.random() * 4);
    const nextSeq = [first];
    setSequence(nextSeq);
    setRound(1);
    playSequence(nextSeq);
  };

  const handlePadPress = (padId: number) => {
    if (phase !== 'playing') return;

    setLitPad(padId);
    playMusicNote(soundEnabled, padId);
    triggerHaptic(hapticsEnabled, 'light');

    const off = setTimeout(() => setLitPad(null), 200);
    timersRef.current.push(off);

    const expected = sequence[inputIndex];
    if (padId !== expected) {
      setPhase('missed');
      triggerHaptic(hapticsEnabled, 'warning');
      playSound(soundEnabled, 'retry');
      return;
    }

    const nextIdx = inputIndex + 1;
    if (nextIdx >= sequence.length) {
      const cleared = sequence.length;
      const earned = computeSimonStars(cleared);
      onProgress(cleared, earned);
      setPhase('celebrating');
      triggerHaptic(hapticsEnabled, 'success');
      playSound(soundEnabled, 'star');

      const nextTimer = setTimeout(() => {
        const nextPad = Math.floor(Math.random() * 4);
        const grown = [...sequence, nextPad];
        setSequence(grown);
        setRound(grown.length);
        playSequence(grown);
      }, 950);
      timersRef.current.push(nextTimer);
    } else {
      setInputIndex(nextIdx);
    }
  };

  const starsNow = computeSimonStars(Math.max(bestRound, round - (phase === 'missed' ? 1 : 0)));

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🎵 Nhớ Nhịp Đèn Nhạc</Text>
          <Text style={styles.title}>
            {round > 0 ? `Vòng ${round}` : 'Sẵn sàng'} • Kỷ lục: {bestRound}
          </Text>
        </View>
        <View style={styles.starPill}>
          <Text style={styles.starText}>⭐ {starsNow}/3</Text>
        </View>
      </View>

      {/* Mascot Status */}
      <View style={styles.guideCard}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={
            phase === 'celebrating'
              ? 'celebrate'
              : phase === 'missed'
                ? 'encourage'
                : phase === 'watching'
                  ? 'curious'
                  : 'happy'
          }
          size={48}
        />
        <Text style={styles.guideText}>
          {phase === 'idle' && 'Nhớ thứ tự 4 đèn nhạc phát sáng rồi bấm lại thật chuẩn! Qua Vòng 6 đạt đủ 3 ⭐ nhé!'}
          {phase === 'watching' && 'Nhìn và nghe kỹ thứ tự đèn sáng nhé! 👀'}
          {phase === 'playing' && `Đến lượt bé! (${inputIndex}/${sequence.length} nốt) 🎵`}
          {phase === 'celebrating' && 'Chuẩn luôn! Chuẩn bị thêm 1 nốt mới nhé! 🎉'}
          {phase === 'missed' && `Bé đã vượt qua ${Math.max(0, round - 1)} vòng! Thử lại nào! 💪`}
        </Text>
      </View>

      {/* 4 Giant Musical Pads */}
      <View style={styles.padsArea}>
        <View style={styles.padGrid}>
          {PADS.map((pad) => {
            const isLit = litPad === pad.id;
            return (
              <Pressable
                key={pad.id}
                style={[
                  styles.pad,
                  {
                    backgroundColor: isLit ? pad.litColor : pad.color,
                    transform: [{ scale: isLit ? 1.05 : 1 }],
                  },
                ]}
                onPress={() => handlePadPress(pad.id)}
                disabled={phase !== 'playing'}
              >
                <Text style={styles.padEmoji}>{pad.emoji}</Text>
                <Text style={styles.padLabel}>{pad.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Bottom Action */}
      <View style={styles.controls}>
        {(phase === 'idle' || phase === 'missed') ? (
          <Pressable style={styles.startBtn} onPress={startNewGame}>
            <Text style={styles.startBtnText}>
              {phase === 'idle' ? '▶ Bắt đầu nghe nhạc!' : '🔄 Chơi lại từ Vòng 1'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.startBtn, { backgroundColor: '#FDE047' }]}
            onPress={() => playSequence(sequence)}
            disabled={phase === 'watching'}
          >
            <Text style={styles.startBtnText}>
              {phase === 'watching' ? '🔊 Đang phát giai điệu...' : '🔁 Nghe lại vòng này'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7', padding: 14, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  backBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  backBtnText: { fontWeight: '800', color: '#334155', fontSize: 14 },
  badge: { fontSize: 12, fontWeight: '800', color: '#64748B' },
  title: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  starPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  starText: { fontWeight: '900', color: '#B45309', fontSize: 15 },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#DDD6FE',
    gap: 10,
  },
  guideText: { flex: 1, fontSize: 14, fontWeight: '700', color: '#334155' },
  padsArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padGrid: {
    width: '100%',
    maxWidth: 350,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    justifyContent: 'center',
    alignContent: 'center',
  },
  pad: {
    width: '46%',
    height: '46%',
    borderRadius: 28,
    borderWidth: 4,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  padEmoji: { fontSize: 34 },
  padLabel: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  controls: { flexDirection: 'row' },
  startBtn: {
    flex: 1,
    minHeight: 58,
    backgroundColor: '#4ADE80',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: { fontSize: 17, fontWeight: '900', color: '#1E293B' },
});
