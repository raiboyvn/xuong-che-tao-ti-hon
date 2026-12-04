import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MascotStyle } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  mascotStyle: MascotStyle;
  bestScore: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onComplete: (score: number, starsEarned: number) => void;
  onBack: () => void;
}

type HoleKind = 'empty' | 'bot' | 'gold' | 'bomb' | 'hit';

const DURATION = 30;

export function computeWhackStars(score: number): number {
  if (score >= 30) return 3;
  if (score >= 18) return 2;
  if (score >= 8) return 1;
  return 0;
}

export const WhackBotStage: React.FC<Props> = ({
  mascotStyle,
  bestScore,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [holes, setHoles] = useState<HoleKind[]>(() => Array(9).fill('empty'));

  const scoreRef = useRef(0);
  const phaseRef = useRef<'idle' | 'playing' | 'over'>('idle');

  const startGame = () => {
    scoreRef.current = 0;
    phaseRef.current = 'playing';
    setScore(0);
    setCombo(0);
    setTimeLeft(DURATION);
    setHoles(Array(9).fill('empty'));
    setPhase('playing');
    playSound(soundEnabled, 'tap');
  };

  useEffect(() => {
    if (phase !== 'playing') return;

    const countdown = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          phaseRef.current = 'over';
          setPhase('over');
          const earned = computeWhackStars(scoreRef.current);
          triggerHaptic(hapticsEnabled, 'success');
          playSound(soundEnabled, 'win');
          onComplete(scoreRef.current, earned);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    let spawnTimer: ReturnType<typeof setTimeout> | null = null;
    const startTs = Date.now();

    const scheduleSpawn = () => {
      if (phaseRef.current !== 'playing') return;
      const elapsed = (Date.now() - startTs) / 1000;
      const interval = Math.max(420, 780 - elapsed * 12);

      spawnTimer = setTimeout(() => {
        if (phaseRef.current !== 'playing') return;
        setHoles((prev) => {
          const next = [...prev];
          // Clear expired holes softly and spawn 1-2 fresh targets
          const emptyIdxs = next
            .map((k, idx) => (k === 'empty' || k === 'hit' ? idx : -1))
            .filter((idx) => idx >= 0);

          if (emptyIdxs.length > 0) {
            const pickIdx = emptyIdxs[Math.floor(Math.random() * emptyIdxs.length)];
            const r = Math.random();
            next[pickIdx] = r < 0.62 ? 'bot' : r < 0.82 ? 'gold' : 'bomb';

            const stayMs = next[pickIdx] === 'gold' ? 950 : 1250;
            setTimeout(() => {
              setHoles((cur) => {
                if (cur[pickIdx] === 'empty' || cur[pickIdx] === 'hit') return cur;
                const cleared = [...cur];
                cleared[pickIdx] = 'empty';
                return cleared;
              });
            }, stayMs);
          }
          return next;
        });
        scheduleSpawn();
      }, interval);
    };

    scheduleSpawn();

    return () => {
      clearInterval(countdown);
      if (spawnTimer) clearTimeout(spawnTimer);
    };
  }, [phase]);

  const handleWhack = (idx: number) => {
    if (phase !== 'playing') return;
    const kind = holes[idx];
    if (kind === 'empty' || kind === 'hit') return;

    const next = [...holes];
    next[idx] = 'hit';
    setHoles(next);

    if (kind === 'bomb') {
      scoreRef.current = Math.max(0, scoreRef.current - 2);
      setScore(scoreRef.current);
      setCombo(0);
      triggerHaptic(hapticsEnabled, 'warning');
      playSound(soundEnabled, 'zap');
    } else {
      const pts = kind === 'gold' ? 3 : 1;
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setCombo((c) => c + 1);
      triggerHaptic(hapticsEnabled, kind === 'gold' ? 'medium' : 'light');
      playSound(soundEnabled, kind === 'gold' ? 'unlock' : 'star');
    }

    setTimeout(() => {
      setHoles((cur) => {
        if (cur[idx] !== 'hit') return cur;
        const copy = [...cur];
        copy[idx] = 'empty';
        return copy;
      });
    }, 180);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={styles.pill}>
          <Text style={styles.pillText}>⏱ {timeLeft}s</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
          <Text style={[styles.pillText, { color: '#B45309' }]}>
            🔨 {score} (🏆 {Math.max(bestScore, score)})
          </Text>
        </View>
      </View>

      <View style={styles.guideBar}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={combo >= 3 ? 'celebrate' : 'happy'}
          size={44}
        />
        <Text style={styles.guideText}>
          {combo >= 3
            ? `🔥 Combo x${combo} cực đỉnh! Đập tiếp nào!`
            : 'Đập 🤖 (+1), đập 🌟 Robot Vàng (+3), tránh 💣 Bom (-2) nhé!'}
        </Text>
      </View>

      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {holes.map((kind, idx) => (
            <Pressable
              key={idx}
              style={[
                styles.hole,
                kind === 'bot' && { backgroundColor: '#DBEAFE', borderColor: '#3B82F6' },
                kind === 'gold' && { backgroundColor: '#FEF08A', borderColor: '#F59E0B' },
                kind === 'bomb' && { backgroundColor: '#FEE2E2', borderColor: '#EF4444' },
                kind === 'hit' && { backgroundColor: '#DCFCE7', borderColor: '#22C55E' },
              ]}
              onPress={() => handleWhack(idx)}
            >
              <Text style={styles.holeEmoji}>
                {kind === 'bot'
                  ? '🤖'
                  : kind === 'gold'
                    ? '🌟'
                    : kind === 'bomb'
                      ? '💣'
                      : kind === 'hit'
                        ? '💥'
                        : '🕳️'}
              </Text>
              {kind === 'gold' && <Text style={styles.bonusTag}>+3</Text>}
            </Pressable>
          ))}
        </View>

        {phase === 'idle' && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="happy" size={78} />
              <Text style={styles.cardTitle}>Đập Robot Tinh Nghịch 🔨</Text>
              <Text style={styles.cardDesc}>
                Trong 30 giây, đập thật nhanh 🤖 (+1) và 🌟 (+3), tuyệt đối né 💣 (-2) để lập kỷ lục nhé!
              </Text>
              <Pressable style={styles.startBtn} onPress={startGame}>
                <Text style={styles.startBtnText}>▶ Bắt đầu đập!</Text>
              </Pressable>
            </View>
          </View>
        )}

        {phase === 'over' && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={78} />
              <Text style={styles.cardTitle}>Hết giờ! Bé đạt {score} điểm 🎉</Text>
              <Text style={styles.starsBig}>
                {'⭐'.repeat(Math.max(1, computeWhackStars(score)))}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                <Pressable style={[styles.startBtn, { flex: 1, backgroundColor: '#FDE047' }]} onPress={startGame}>
                  <Text style={styles.startBtnText}>🔄 Chơi lại</Text>
                </Pressable>
                <Pressable style={[styles.startBtn, { flex: 1 }]} onPress={onBack}>
                  <Text style={styles.startBtnText}>🗺️ Bản đồ</Text>
                </Pressable>
              </View>
            </View>
          </View>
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  backBtnText: { fontWeight: '800', color: '#334155', fontSize: 13.5 },
  pill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#93C5FD',
  },
  pillText: { fontWeight: '900', fontSize: 15, color: '#1D4ED8' },
  guideBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FDE68A',
    gap: 10,
  },
  guideText: { flex: 1, fontSize: 13.5, fontWeight: '800', color: '#334155' },
  gridWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  grid: {
    width: '100%',
    maxWidth: 355,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    alignContent: 'center',
  },
  hole: {
    width: '30.5%',
    height: '30.5%',
    backgroundColor: '#E2E8F0',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  holeEmoji: { fontSize: 42 },
  bonusTag: {
    position: 'absolute',
    top: 6,
    right: 8,
    fontSize: 12,
    fontWeight: '900',
    color: '#B45309',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    maxWidth: 315,
    gap: 10,
    borderWidth: 3,
    borderColor: '#F59E0B',
  },
  cardTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  cardDesc: { fontSize: 13.5, color: '#475569', textAlign: 'center', fontWeight: '600' },
  starsBig: { fontSize: 30, letterSpacing: 6 },
  startBtn: {
    backgroundColor: '#4ADE80',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  startBtnText: { fontSize: 15.5, fontWeight: '900', color: '#1E293B' },
});
