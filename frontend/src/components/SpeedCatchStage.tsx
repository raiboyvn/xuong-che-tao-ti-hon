import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../data/levels';
import { LevelDefinition, MascotStyle } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  level: LevelDefinition;
  mascotStyle: MascotStyle;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onComplete: (starsEarned: number) => void;
  onBack: () => void;
}

interface FallingItem {
  id: number;
  x: number;
  y: number;
  speed: number;
  kind: 'star' | 'gear' | 'cloud';
}

export const SpeedCatchStage: React.FC<Props> = ({
  level,
  mascotStyle,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const duration = level.durationSec ?? 30;
  const targetScore = level.targetScore ?? 12;

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [score, setScore] = useState(0);
  const [playerX, setPlayerX] = useState(VIRTUAL_WIDTH / 2);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [stageWidth, setStageWidth] = useState(VIRTUAL_WIDTH);

  const playerXRef = useRef(VIRTUAL_WIDTH / 2);
  const scoreRef = useRef(0);
  const nextIdRef = useRef(1);
  const itemsRef = useRef<FallingItem[]>([]);
  const rafRef = useRef<number | null>(null);

  const setPlayerDirect = (virtualX: number) => {
    const clamped = Math.max(30, Math.min(VIRTUAL_WIDTH - 30, virtualX));
    playerXRef.current = clamped;
    setPlayerX(clamped);
  };

  const movePlayer = (delta: number) => {
    setPlayerDirect(playerXRef.current + delta);
    playSound(soundEnabled, 'tap');
  };

  const dragResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => started && !finished,
        onMoveShouldSetPanResponder: () => started && !finished,
        onPanResponderGrant: (evt) => {
          const vx = (evt.nativeEvent.locationX / Math.max(1, stageWidth)) * VIRTUAL_WIDTH;
          setPlayerDirect(vx);
        },
        onPanResponderMove: (evt) => {
          const vx = (evt.nativeEvent.locationX / Math.max(1, stageWidth)) * VIRTUAL_WIDTH;
          setPlayerDirect(vx);
        },
      }),
    [started, finished, stageWidth]
  );

  // PC keyboard Left/Right support
  useEffect(() => {
    if (Platform.OS !== 'web' || !started || finished || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') movePlayer(-42);
      else if (e.key === 'ArrowRight') movePlayer(42);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, finished, soundEnabled]);

  useEffect(() => {
    if (!started || finished) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFinished(true);
          const earned =
            scoreRef.current >= targetScore
              ? 3
              : scoreRef.current >= Math.ceil(targetScore * 0.6)
                ? 2
                : 1;
          triggerHaptic(hapticsEnabled, 'success');
          playSound(soundEnabled, 'win');
          onComplete(earned);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    let lastSpawn = Date.now();
    let lastFrame = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const startTs = Date.now();

    const loop = (nowPerf?: number) => {
      const now = Date.now();
      const perfNow = nowPerf ?? (typeof performance !== 'undefined' ? performance.now() : now);
      const dtScale = Math.min(2, Math.max(0.4, (perfNow - lastFrame) / 16.67));
      lastFrame = perfNow;

      const elapsedSec = (now - startTs) / 1000;
      const spawnInterval = Math.max(420, 820 - elapsedSec * 12);

      if (now - lastSpawn > spawnInterval) {
        lastSpawn = now;
        const r = Math.random();
        const kind: FallingItem['kind'] = r < 0.55 ? 'star' : r < 0.8 ? 'gear' : 'cloud';
        itemsRef.current.push({
          id: nextIdRef.current++,
          x: 34 + Math.random() * (VIRTUAL_WIDTH - 68),
          y: -20,
          speed: 3.2 + Math.min(3.2, elapsedSec * 0.1) + Math.random() * 1.4,
          kind,
        });
      }

      const catchY = VIRTUAL_HEIGHT - 64;
      const kept: FallingItem[] = [];

      for (const item of itemsRef.current) {
        const ny = item.y + item.speed * dtScale;
        const caught =
          Math.abs(ny - catchY) < 30 && Math.abs(item.x - playerXRef.current) < 38;

        if (caught) {
          if (item.kind === 'cloud') {
            scoreRef.current = Math.max(0, scoreRef.current - 1);
            triggerHaptic(hapticsEnabled, 'warning');
            playSound(soundEnabled, 'zap');
          } else {
            scoreRef.current += item.kind === 'gear' ? 2 : 1;
            triggerHaptic(hapticsEnabled, 'light');
            playSound(soundEnabled, 'star');
          }
          setScore(scoreRef.current);
          continue;
        }

        if (ny < VIRTUAL_HEIGHT + 24) {
          kept.push({ ...item, y: ny });
        }
      }

      itemsRef.current = kept;
      setItems([...kept]);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      clearInterval(timer);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [started, finished]);

  const restart = () => {
    itemsRef.current = [];
    scoreRef.current = 0;
    playerXRef.current = VIRTUAL_WIDTH / 2;
    setItems([]);
    setScore(0);
    setPlayerX(VIRTUAL_WIDTH / 2);
    setTimeLeft(duration);
    setFinished(false);
    setStarted(true);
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
            ⭐ {score}/{targetScore}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.stage,
          Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : undefined,
        ]}
        onLayout={(e: LayoutChangeEvent) => {
          if (e.nativeEvent.layout.width > 0) setStageWidth(e.nativeEvent.layout.width);
        }}
        {...dragResponder.panHandlers}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${VIRTUAL_WIDTH} ${VIRTUAL_HEIGHT}`}>
          <Rect x="0" y="0" width={VIRTUAL_WIDTH} height={VIRTUAL_HEIGHT} fill="#EFF6FF" rx="20" />

          {items.map((it) => (
            <G key={it.id} transform={`translate(${it.x}, ${it.y})`}>
              {it.kind === 'star' && (
                <Polygon
                  points="0,-14 4,-4 14,-4 6,2 9,12 0,6 -9,12 -6,2 -14,-4 -4,-4"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2"
                />
              )}
              {it.kind === 'gear' && (
                <G>
                  <Circle r="14" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
                  <Circle r="5" fill="#FFFFFF" />
                </G>
              )}
              {it.kind === 'cloud' && (
                <G>
                  <Circle cx="-8" cy="0" r="11" fill="#64748B" />
                  <Circle cx="8" cy="0" r="11" fill="#64748B" />
                  <Circle cx="0" cy="-6" r="12" fill="#475569" />
                  <Polygon points="-2,4 4,4 0,14 6,14 -3,24 -1,14 -6,14" fill="#FDE047" />
                </G>
              )}
            </G>
          ))}

          {/* Player Basket / Mascot */}
          <G transform={`translate(${playerX}, ${VIRTUAL_HEIGHT - 64})`}>
            <Circle r="24" fill={mascotStyle.color} stroke="#1E293B" strokeWidth="3.5" />
            <Circle cx="-7" cy="-5" r="3.5" fill="#1E293B" />
            <Circle cx="7" cy="-5" r="3.5" fill="#1E293B" />
          </G>
        </Svg>

        {!started && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="happy" size={84} />
              <Text style={styles.cardTitle}>Cơn Mưa Bánh Răng ⚡</Text>
              <Text style={styles.cardDesc}>
                Bấm nút Trái / Phải thật nhanh để hứng ⭐ (+1) và bánh răng xanh (+2), né mây sét nhé!
              </Text>
              <Pressable style={styles.startBtn} onPress={restart}>
                <Text style={styles.startBtnText}>▶ Chơi ngay!</Text>
              </Pressable>
            </View>
          </View>
        )}

        {finished && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={84} />
              <Text style={styles.cardTitle}>Hết giờ! Bé đạt {score} điểm 🎉</Text>
              <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                <Pressable style={[styles.startBtn, { flex: 1, backgroundColor: '#FDE047' }]} onPress={restart}>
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

      {/* Big Left / Right reflex buttons */}
      <View style={styles.controls}>
        <Pressable style={styles.dirBtn} onPress={() => movePlayer(-48)}>
          <Text style={styles.dirBtnText}>⬅ TRÁI</Text>
        </Pressable>
        <Pressable style={styles.dirBtn} onPress={() => movePlayer(48)}>
          <Text style={styles.dirBtnText}>PHẢI ➡</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7', padding: 14, gap: 10 },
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
  pill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#93C5FD',
  },
  pillText: { fontWeight: '900', fontSize: 16, color: '#1D4ED8' },
  stage: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#93C5FD',
    overflow: 'hidden',
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    gap: 10,
    borderWidth: 3,
    borderColor: '#60A5FA',
  },
  cardTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  cardDesc: { fontSize: 14, color: '#475569', textAlign: 'center', fontWeight: '600' },
  startBtn: {
    backgroundColor: '#4ADE80',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  startBtnText: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  controls: { flexDirection: 'row', gap: 12 },
  dirBtn: {
    flex: 1,
    minHeight: 62,
    backgroundColor: '#60A5FA',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirBtnText: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
});
