import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';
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

interface Obstacle {
  id: number;
  x: number;
  height: number;
  width: number;
}

interface FloatingStar {
  id: number;
  x: number;
  y: number;
}

const W = 360;
const H = 360;
const GROUND_Y = 295;
const PLAYER_X = 78;
const PLAYER_R = 20;

export function computeRunnerStars(score: number): number {
  if (score >= 30) return 3;
  if (score >= 16) return 2;
  if (score >= 6) return 1;
  return 0;
}

export const RunnerJumpStage: React.FC<Props> = ({
  mascotStyle,
  bestScore,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const [phase, setPhase] = useState<'idle' | 'running' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [playerY, setPlayerY] = useState(GROUND_Y - PLAYER_R);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [stars, setStars] = useState<FloatingStar[]>([]);

  const phaseRef = useRef<'idle' | 'running' | 'over'>('idle');
  const yRef = useRef(GROUND_Y - PLAYER_R);
  const vyRef = useRef(0);
  const jumpsLeftRef = useRef(2);
  const scoreRef = useRef(0);
  const obsRef = useRef<Obstacle[]>([]);
  const starsRef = useRef<FloatingStar[]>([]);
  const nextIdRef = useRef(1);
  const rafRef = useRef<number | null>(null);

  const jump = () => {
    if (phaseRef.current !== 'running') return;
    if (jumpsLeftRef.current > 0) {
      vyRef.current = jumpsLeftRef.current === 2 ? -10.8 : -9.5;
      jumpsLeftRef.current -= 1;
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'bounce');
    }
  };

  const startGame = () => {
    yRef.current = GROUND_Y - PLAYER_R;
    vyRef.current = 0;
    jumpsLeftRef.current = 2;
    scoreRef.current = 0;
    obsRef.current = [];
    starsRef.current = [];
    setPlayerY(GROUND_Y - PLAYER_R);
    setScore(0);
    setObstacles([]);
    setStars([]);
    phaseRef.current = 'running';
    setPhase('running');
    playSound(soundEnabled, 'tap');
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (phaseRef.current === 'running') jump();
        else startGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [soundEnabled, hapticsEnabled]);

  useEffect(() => {
    if (phase !== 'running') return;

    let lastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let distAccum = 0;
    let obsCooldown = 900;
    let starCooldown = 650;
    const startMs = Date.now();

    const loop = (nowPerf?: number) => {
      if (phaseRef.current !== 'running') return;
      const now = nowPerf ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const dtMs = Math.min(28, Math.max(8, now - lastTs));
      const dt = dtMs / 16.67;
      lastTs = now;

      const elapsed = (Date.now() - startMs) / 1000;
      const speed = 4.2 + Math.min(4.0, elapsed * 0.12);

      // Gravity & jump
      vyRef.current += 0.56 * dt;
      yRef.current += vyRef.current * dt;
      if (yRef.current >= GROUND_Y - PLAYER_R) {
        yRef.current = GROUND_Y - PLAYER_R;
        vyRef.current = 0;
        jumpsLeftRef.current = 2;
      }

      // Distance points
      distAccum += dtMs;
      if (distAccum >= 650) {
        distAccum -= 650;
        scoreRef.current += 1;
        setScore(scoreRef.current);
      }

      // Spawn obstacles
      obsCooldown -= dtMs;
      if (obsCooldown <= 0) {
        obsCooldown = Math.max(820, 1450 - elapsed * 18) + Math.random() * 450;
        const tall = Math.random() > 0.55;
        obsRef.current.push({
          id: nextIdRef.current++,
          x: W + 30,
          width: tall ? 28 : 24,
          height: tall ? 48 : 34,
        });
      }

      // Spawn stars
      starCooldown -= dtMs;
      if (starCooldown <= 0) {
        starCooldown = 900 + Math.random() * 600;
        starsRef.current.push({
          id: nextIdRef.current++,
          x: W + 24,
          y: GROUND_Y - 75 - Math.random() * 90,
        });
      }

      // Move & collide obstacles
      const keptObs: Obstacle[] = [];
      for (const o of obsRef.current) {
        const nx = o.x - speed * dt;
        const hitX = Math.abs(PLAYER_X - (nx + o.width / 2)) < PLAYER_R + o.width / 2 - 6;
        const hitY = yRef.current + PLAYER_R - 5 > GROUND_Y - o.height;
        if (hitX && hitY) {
          phaseRef.current = 'over';
          setPhase('over');
          const earned = computeRunnerStars(scoreRef.current);
          triggerHaptic(hapticsEnabled, 'warning');
          playSound(soundEnabled, 'retry');
          onComplete(scoreRef.current, earned);
          return;
        }
        if (nx > -40) keptObs.push({ ...o, x: nx });
      }
      obsRef.current = keptObs;

      // Move & collect stars
      const keptStars: FloatingStar[] = [];
      for (const s of starsRef.current) {
        const nx = s.x - speed * dt;
        if (Math.hypot(PLAYER_X - nx, yRef.current - s.y) < PLAYER_R + 18) {
          scoreRef.current += 3;
          setScore(scoreRef.current);
          triggerHaptic(hapticsEnabled, 'light');
          playSound(soundEnabled, 'star');
          continue;
        }
        if (nx > -24) keptStars.push({ ...s, x: nx });
      }
      starsRef.current = keptStars;

      setPlayerY(yRef.current);
      setObstacles([...keptObs]);
      setStars([...keptStars]);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [phase]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🏃 Bíp Nhảy Vượt Gai</Text>
          <Text style={styles.title}>
            Điểm: {score} • 🏆 {Math.max(bestScore, score)}
          </Text>
        </View>
        <View style={styles.starPill}>
          <Text style={styles.starText}>⭐ {computeRunnerStars(Math.max(bestScore, score))}/3</Text>
        </View>
      </View>

      <Pressable
        style={[
          styles.stage,
          Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none' } as object) : undefined,
        ]}
        onPress={phase === 'running' ? jump : undefined}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          {/* Sky & clouds */}
          <Rect x="0" y="0" width={W} height={GROUND_Y} fill="#DBEAFE" />
          <Circle cx="75" cy="65" r="22" fill="#FFFFFF" opacity={0.8} />
          <Circle cx="98" cy="65" r="18" fill="#FFFFFF" opacity={0.8} />
          <Circle cx="265" cy="85" r="24" fill="#FFFFFF" opacity={0.8} />
          <Circle cx="290" cy="85" r="18" fill="#FFFFFF" opacity={0.8} />

          {/* Grass ground */}
          <Rect x="0" y={GROUND_Y} width={W} height={H - GROUND_Y} fill="#4ADE80" />
          <Rect x="0" y={GROUND_Y} width={W} height="8" fill="#22C55E" />

          {/* Floating Stars */}
          {stars.map((s) => (
            <G key={s.id} transform={`translate(${s.x}, ${s.y})`}>
              <Polygon
                points="0,-13 4,-4 13,-4 6,2 8,11 0,6 -8,11 -6,2 -13,-4 -4,-4"
                fill="#FACC15"
                stroke="#B45309"
                strokeWidth="2"
              />
            </G>
          ))}

          {/* Obstacles */}
          {obstacles.map((o) => (
            <Rect
              key={o.id}
              x={o.x}
              y={GROUND_Y - o.height}
              width={o.width}
              height={o.height}
              rx={7}
              fill="#FF5D73"
              stroke="#1E293B"
              strokeWidth="3"
            />
          ))}

          {/* Running Mascot Bíp */}
          <G transform={`translate(${PLAYER_X}, ${playerY})`}>
            <Circle r={PLAYER_R} fill={mascotStyle.color} stroke="#1E293B" strokeWidth="3.5" />
            <Circle cx="-5" cy="-5" r="3" fill="#1E293B" />
            <Circle cx="7" cy="-5" r="3" fill="#1E293B" />
            <Path d="M-4 5 Q2 10 8 5" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          </G>
        </Svg>

        {phase === 'idle' && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="happy" size={78} />
              <Text style={styles.cardTitle}>Bíp Nhảy Vượt Gai 🏃</Text>
              <Text style={styles.cardDesc}>
                Chạm màn hình để nhảy (chạm 2 lần để nhảy kép trên không!), ăn sao vàng (+3) và né khối đỏ nhé!
              </Text>
              <Pressable style={styles.startBtn} onPress={startGame}>
                <Text style={styles.startBtnText}>▶ Chạy ngay!</Text>
              </Pressable>
            </View>
          </View>
        )}

        {phase === 'over' && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="encourage" size={78} />
              <Text style={styles.cardTitle}>Chạm vật cản! Bé đạt {score} điểm 🎉</Text>
              <Text style={styles.starsBig}>
                {'⭐'.repeat(Math.max(1, computeRunnerStars(score)))}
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
      </Pressable>

      <Pressable style={styles.jumpBtn} onPress={phase === 'running' ? jump : startGame}>
        <Text style={styles.jumpBtnText}>
          {phase === 'running' ? '⬆️ NHẢY! (Chạm 2 lần nhảy kép)' : '▶ BẮT ĐẦU CHẠY'}
        </Text>
      </Pressable>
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
  badge: { fontSize: 11.5, fontWeight: '800', color: '#64748B' },
  title: { fontSize: 15.5, fontWeight: '900', color: '#1E293B' },
  starPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  starText: { fontWeight: '900', color: '#B45309', fontSize: 14.5 },
  stage: {
    flex: 1,
    borderRadius: 24,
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
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    maxWidth: 315,
    gap: 10,
    borderWidth: 3,
    borderColor: '#60A5FA',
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
  jumpBtn: {
    minHeight: 62,
    backgroundColor: '#FF8A3D',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpBtnText: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
});
