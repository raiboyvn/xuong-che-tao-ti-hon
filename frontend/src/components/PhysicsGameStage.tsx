import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Matter from 'matter-js';
import Svg, { Circle, G, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../data/levels';
import { LevelDefinition, MascotStyle, Point } from '../types/game';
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

type StageStatus = 'planning' | 'running' | 'won' | 'retry';

const BALL_RADIUS = 18;
const STAR_RADIUS = 18;
const GOAL_RADIUS = 24;

function pathLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

export const PhysicsGameStage: React.FC<Props> = ({
  level,
  mascotStyle,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const [status, setStatus] = useState<StageStatus>('planning');
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [activeStroke, setActiveStroke] = useState<Point[]>([]);
  const [ballPos, setBallPos] = useState<Point>(level.start ?? { x: 60, y: 120 });
  const [ballAngle, setBallAngle] = useState<number>(0);
  const [collectedStars, setCollectedStars] = useState<string[]>([]);
  const [bouncePulse, setBouncePulse] = useState<boolean>(false);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: VIRTUAL_WIDTH,
    height: VIRTUAL_HEIGHT,
  });

  const engineRef = useRef<Matter.Engine | null>(null);
  const ballRef = useRef<Matter.Body | null>(null);
  const rafRef = useRef<number | null>(null);
  const statusRef = useRef<StageStatus>('planning');
  const collectedRef = useRef<Set<string>>(new Set());
  const activeStrokeRef = useRef<Point[]>([]);
  const strokesRef = useRef<Point[][]>([]);

  const maxInk = level.maxInk ?? 450;

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  // Reset when level changes
  useEffect(() => {
    stopSimulation();
    setStrokes([]);
    setActiveStroke([]);
    strokesRef.current = [];
    activeStrokeRef.current = [];
    setCollectedStars([]);
    collectedRef.current = new Set();
    setBallPos(level.start ?? { x: 60, y: 120 });
    setBallAngle(0);
    setStatus('planning');
  }, [level.id]);

  useEffect(() => {
    return () => stopSimulation();
  }, []);

  const usedInk = useMemo(() => {
    const saved = strokes.reduce((acc, s) => acc + pathLength(s), 0);
    return Math.round(saved + pathLength(activeStroke));
  }, [strokes, activeStroke]);

  const inkPercent = Math.max(0, Math.min(100, Math.round(((maxInk - usedInk) / maxInk) * 100)));

  const stopSimulation = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (engineRef.current) {
      Matter.World.clear(engineRef.current.world, false);
      Matter.Engine.clear(engineRef.current);
      engineRef.current = null;
    }
    ballRef.current = null;
  };

  const toVirtual = (lx: number, ly: number): Point => {
    const sx = VIRTUAL_WIDTH / Math.max(1, stageSize.width);
    const sy = VIRTUAL_HEIGHT / Math.max(1, stageSize.height);
    return {
      x: Math.max(6, Math.min(VIRTUAL_WIDTH - 6, lx * sx)),
      y: Math.max(6, Math.min(VIRTUAL_HEIGHT - 6, ly * sy)),
    };
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () =>
          level.mode === 'draw' && statusRef.current === 'planning',
        onMoveShouldSetPanResponder: () =>
          level.mode === 'draw' && statusRef.current === 'planning',
        onPanResponderGrant: (evt) => {
          if (level.mode !== 'draw' || statusRef.current !== 'planning') return;
          const currentInk = strokesRef.current.reduce((acc, s) => acc + pathLength(s), 0);
          if (currentInk >= maxInk) return;
          const pt = toVirtual(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
          activeStrokeRef.current = [pt];
          setActiveStroke([pt]);
        },
        onPanResponderMove: (evt) => {
          if (level.mode !== 'draw' || statusRef.current !== 'planning') return;
          const prev = activeStrokeRef.current;
          if (prev.length === 0) return;
          const pt = toVirtual(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
          const last = prev[prev.length - 1];
          const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
          if (dist < 10) return;

          const currentInk =
            strokesRef.current.reduce((acc, s) => acc + pathLength(s), 0) + pathLength(prev);
          if (currentInk + dist > maxInk) return;

          const next = [...prev, pt];
          activeStrokeRef.current = next;
          setActiveStroke(next);
        },
        onPanResponderRelease: () => {
          if (activeStrokeRef.current.length >= 2) {
            const finished = activeStrokeRef.current;
            setStrokes((prev) => [...prev, finished]);
            triggerHaptic(hapticsEnabled, 'light');
            playSound(soundEnabled, 'draw');
          }
          activeStrokeRef.current = [];
          setActiveStroke([]);
        },
      }),
    [level.mode, maxInk, stageSize.width, stageSize.height, hapticsEnabled, soundEnabled]
  );

  const startSimulation = () => {
    stopSimulation();
    const startPt = level.start ?? { x: 60, y: 120 };
    const goalPt = level.goal ?? { x: 300, y: 240 };

    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0.9, scale: 0.001 },
    });
    engineRef.current = engine;

    const ball = Matter.Bodies.circle(startPt.x, startPt.y, BALL_RADIUS, {
      restitution: 0.45,
      friction: 0.02,
      frictionAir: 0.004,
      label: 'mascot',
    });
    ballRef.current = ball;

    const bodies: Matter.Body[] = [ball];

    // Add level platforms
    for (const p of level.platforms ?? []) {
      const body = Matter.Bodies.rectangle(p.x, p.y, p.width, p.height, {
        isStatic: true,
        angle: p.angle ?? 0,
        restitution: p.kind === 'bounce' ? 1.05 : 0.3,
        friction: 0.03,
        label: p.kind ?? 'solid',
      });
      bodies.push(body);
    }

    // Add player-drawn strokes as smooth static physics segments
    for (const stroke of strokesRef.current) {
      for (let i = 1; i < stroke.length; i++) {
        const p1 = stroke[i - 1];
        const p2 = stroke[i];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const segLen = Math.hypot(dx, dy);
        if (segLen < 4) continue;
        const seg = Matter.Bodies.rectangle(
          (p1.x + p2.x) / 2,
          (p1.y + p2.y) / 2,
          segLen + 6,
          10,
          {
            isStatic: true,
            angle: Math.atan2(dy, dx),
            restitution: 0.25,
            friction: 0.02,
            label: 'drawn',
          }
        );
        bodies.push(seg);
      }
    }

    // Gentle side walls so ball doesn't clip out unexpectedly
    bodies.push(
      Matter.Bodies.rectangle(-12, VIRTUAL_HEIGHT / 2, 24, VIRTUAL_HEIGHT, { isStatic: true }),
      Matter.Bodies.rectangle(VIRTUAL_WIDTH + 12, VIRTUAL_HEIGHT / 2, 24, VIRTUAL_HEIGHT, {
        isStatic: true,
      })
    );

    Matter.World.add(engine.world, bodies);

    // Give mascot a gentle forward nudge to feel lively
    Matter.Body.setVelocity(ball, { x: 1.5, y: 0 });

    collectedRef.current = new Set();
    setCollectedStars([]);
    setStatus('running');
    statusRef.current = 'running';
    triggerHaptic(hapticsEnabled, 'medium');
    playSound(soundEnabled, 'tap');

    let lastFrameTs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const step = (nowTs?: number) => {
      if (statusRef.current !== 'running' || !engineRef.current || !ballRef.current) return;

      const now = nowTs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const dt = Math.min(22, Math.max(8, now - lastFrameTs));
      lastFrameTs = now;

      Matter.Engine.update(engineRef.current, dt);
      const pos = ballRef.current.position;
      setBallPos({ x: pos.x, y: pos.y });
      setBallAngle(ballRef.current.angle);

      // Check star pickups
      for (const star of level.stars ?? []) {
        if (!collectedRef.current.has(star.id)) {
          const d = Math.hypot(pos.x - star.x, pos.y - star.y);
          if (d < BALL_RADIUS + STAR_RADIUS) {
            collectedRef.current.add(star.id);
            setCollectedStars(Array.from(collectedRef.current));
            triggerHaptic(hapticsEnabled, 'light');
            playSound(soundEnabled, 'star');
          }
        }
      }

      // Check hazard collision
      for (const p of level.platforms ?? []) {
        if (p.kind === 'hazard') {
          const hitX = Math.abs(pos.x - p.x) < p.width / 2 + BALL_RADIUS - 4;
          const hitY = Math.abs(pos.y - p.y) < p.height / 2 + BALL_RADIUS - 4;
          if (hitX && hitY) {
            setStatus('retry');
            statusRef.current = 'retry';
            triggerHaptic(hapticsEnabled, 'warning');
            playSound(soundEnabled, 'retry');
            stopSimulation();
            return;
          }
        }
      }

      // Check goal reached
      if (Math.hypot(pos.x - goalPt.x, pos.y - goalPt.y) < BALL_RADIUS + GOAL_RADIUS) {
        const earned = Math.max(1, Math.min(3, collectedRef.current.size || 1));
        setStatus('won');
        statusRef.current = 'won';
        triggerHaptic(hapticsEnabled, 'success');
        playSound(soundEnabled, 'win');
        stopSimulation();
        onComplete(earned);
        return;
      }

      // Check out-of-bounds (Fail-Soft)
      if (pos.y > VIRTUAL_HEIGHT + 45) {
        setStatus('retry');
        statusRef.current = 'retry';
        triggerHaptic(hapticsEnabled, 'warning');
        playSound(soundEnabled, 'retry');
        stopSimulation();
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleBounceBoost = () => {
    if (statusRef.current !== 'running' || !ballRef.current) return;
    const bouncePad = (level.platforms ?? []).find((p) => p.kind === 'bounce');
    if (!bouncePad) return;

    const pos = ballRef.current.position;
    const dist = Math.hypot(pos.x - bouncePad.x, pos.y - bouncePad.y);
    setBouncePulse(true);
    setTimeout(() => setBouncePulse(false), 260);

    // Forgiving timing window so kids aged 6+ can nail the reflex jump!
    if (dist < 95) {
      Matter.Body.setVelocity(ballRef.current, { x: 5.4, y: -11.5 });
      triggerHaptic(hapticsEnabled, 'success');
      playSound(soundEnabled, 'bounce');
    } else {
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'tap');
    }
  };

  const handleRetry = () => {
    stopSimulation();
    setBallPos(level.start ?? { x: 60, y: 120 });
    setBallAngle(0);
    setCollectedStars([]);
    collectedRef.current = new Set();
    setStatus('planning');
  };

  const handleClearStrokes = () => {
    setStrokes([]);
    setActiveStroke([]);
    strokesRef.current = [];
    activeStrokeRef.current = [];
    triggerHaptic(hapticsEnabled, 'light');
  };

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setStageSize({ width, height });
    }
  };

  const goalPt = level.goal ?? { x: 300, y: 240 };

  const webTouchLock =
    Platform.OS === 'web'
      ? ({ touchAction: 'none', userSelect: 'none', cursor: level.mode === 'draw' ? 'crosshair' : 'default' } as object)
      : undefined;

  const staticScene = useMemo(
    () => (
      <>
        <Rect x="0" y="0" width={VIRTUAL_WIDTH} height={VIRTUAL_HEIGHT} fill="#FFFDF5" rx="20" />
        {[100, 200, 300, 400].map((y) => (
          <Line
            key={`h-${y}`}
            x1="0"
            y1={y}
            x2={VIRTUAL_WIDTH}
            y2={y}
            stroke="#F1EDE1"
            strokeWidth="1.5"
          />
        ))}
        {[90, 180, 270].map((x) => (
          <Line
            key={`v-${x}`}
            x1={x}
            y1="0"
            x2={x}
            y2={VIRTUAL_HEIGHT}
            stroke="#F1EDE1"
            strokeWidth="1.5"
          />
        ))}
        {(level.platforms ?? []).map((p) => {
          const deg = ((p.angle ?? 0) * 180) / Math.PI;
          const fill = p.kind === 'bounce' && bouncePulse ? '#FFE97F' : (p.color ?? '#6BCB77');
          return (
            <G key={p.id} transform={`translate(${p.x}, ${p.y}) rotate(${deg})`}>
              <Rect
                x={-p.width / 2}
                y={-p.height / 2}
                width={p.width}
                height={p.height}
                rx={10}
                fill={fill}
                stroke="#1E293B"
                strokeWidth="3"
              />
              {p.kind === 'hazard' && (
                <Polygon
                  points={`${-p.width / 2 + 8},${-p.height / 2} ${-p.width / 2 + 18},${-p.height / 2 - 12} ${-p.width / 2 + 28},${-p.height / 2} 0,${-p.height / 2 - 12} ${p.width / 2 - 28},${-p.height / 2} ${p.width / 2 - 18},${-p.height / 2 - 12} ${p.width / 2 - 8},${-p.height / 2}`}
                  fill="#FF5D73"
                  stroke="#1E293B"
                  strokeWidth="2"
                />
              )}
            </G>
          );
        })}
        {strokes.map((s, idx) => (
          <Polyline
            key={`stroke-${idx}`}
            points={s.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#334155"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        <G transform={`translate(${goalPt.x}, ${goalPt.y})`}>
          <Circle r="22" fill="#DCFCE7" stroke="#22C55E" strokeWidth="3" strokeDasharray="5,4" />
          <Line x1="-6" y1="14" x2="-6" y2="-16" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <Polygon points="-6,-16 14,-8 -6,0" fill="#22C55E" stroke="#1E293B" strokeWidth="2" />
        </G>
      </>
    ),
    [level.platforms, bouncePulse, strokes, goalPt.x, goalPt.y]
  );

  return (
    <View style={styles.container}>
      {/* Top HUD */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack} accessibilityLabel="Quay lại bản đồ">
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={styles.titleBox}>
          <Text style={styles.levelBadge}>Màn {level.id} • {level.worldName}</Text>
          <Text style={styles.levelTitle}>{level.title}</Text>
        </View>
        <View style={styles.starHud}>
          <Text style={styles.starHudText}>⭐ {collectedStars.length}/3</Text>
        </View>
      </View>

      {/* Mascot speech prompt */}
      <View style={styles.promptBanner}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={
            status === 'won'
              ? 'celebrate'
              : status === 'retry'
                ? 'encourage'
                : status === 'running'
                  ? 'happy'
                  : 'curious'
          }
          size={44}
        />
        <Text style={styles.promptText}>
          {status === 'won'
            ? 'Tuyệt vời quá! Bé giỏi thật đấy! 🎉'
            : status === 'retry'
              ? 'Suýt được rồi! Mình thử cách sáng tạo khác nhé!'
              : level.subtitle}
        </Text>
      </View>

      {/* Ink meter for draw mode */}
      {level.mode === 'draw' && (
        <View style={styles.inkRow}>
          <Text style={styles.inkLabel}>✏️ Mực vẽ:</Text>
          <View style={styles.inkTrack}>
            <View style={[styles.inkFill, { width: `${inkPercent}%` }]} />
          </View>
          <Text style={styles.inkPct}>{inkPercent}%</Text>
        </View>
      )}

      {/* Interactive Physics Canvas */}
      <View
        style={[styles.stageWrapper, webTouchLock]}
        onLayout={onStageLayout}
        {...panResponder.panHandlers}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VIRTUAL_WIDTH} ${VIRTUAL_HEIGHT}`}
          preserveAspectRatio="none"
        >
          {staticScene}

          {/* Show-don't-tell dashed hint path on Level 1 */}
          {level.hintPath && status === 'planning' && strokes.length === 0 && (
            <Polyline
              points={level.hintPath.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#FF8A3D"
              strokeWidth="6"
              strokeDasharray="10,10"
              strokeLinecap="round"
              opacity={0.55}
            />
          )}

          {activeStroke.length >= 2 && (
            <Polyline
              points={activeStroke.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#FF8A3D"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Collectible Stars */}
          {(level.stars ?? []).map((s) => {
            if (collectedStars.includes(s.id)) return null;
            return (
              <G key={s.id} transform={`translate(${s.x}, ${s.y})`}>
                <Circle r="16" fill="#FEF08A" opacity={0.45} />
                <Polygon
                  points="0,-13 4,-4 13,-4 6,2 8,11 0,6 -8,11 -6,2 -13,-4 -4,-4"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2"
                />
              </G>
            );
          })}

          {/* Rolling Mascot Ball */}
          <G transform={`translate(${ballPos.x}, ${ballPos.y}) rotate(${(ballAngle * 180) / Math.PI})`}>
            <Circle r={BALL_RADIUS} fill={mascotStyle.color} stroke="#1E293B" strokeWidth="3.5" />
            <Circle cx="-6" cy="-5" r="3" fill="#1E293B" />
            <Circle cx="6" cy="-5" r="3" fill="#1E293B" />
            <Path d="M-6 4 Q0 10 6 4" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          </G>
        </Svg>

        {/* Celebration / Retry Overlay */}
        {(status === 'won' || status === 'retry') && (
          <View style={styles.overlay}>
            <View style={styles.overlayCard}>
              <MascotAvatar
                styleConfig={mascotStyle}
                expression={status === 'won' ? 'celebrate' : 'encourage'}
                size={84}
              />
              <Text style={styles.overlayTitle}>
                {status === 'won' ? 'Hoàn thành xuất sắc! 🎉' : 'Thử lại lần nữa nhé! 💪'}
              </Text>
              {status === 'won' && (
                <Text style={styles.overlayStars}>
                  {'⭐'.repeat(Math.max(1, collectedStars.length))}
                </Text>
              )}
              <View style={styles.overlayActions}>
                <Pressable style={[styles.bigBtn, styles.secondaryBtn]} onPress={handleRetry}>
                  <Text style={styles.bigBtnText}>🔄 Chơi lại</Text>
                </Pressable>
                <Pressable style={[styles.bigBtn, styles.primaryBtn]} onPress={onBack}>
                  <Text style={styles.bigBtnText}>🗺️ Màn tiếp</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Bottom Controls — Oversized kid-friendly touch targets (>= 54dp) */}
      <View style={styles.controls}>
        {level.mode === 'draw' && status === 'planning' && (
          <>
            <Pressable style={[styles.bigBtn, styles.clearBtn]} onPress={handleClearStrokes}>
              <Text style={styles.bigBtnText}>🧹 Xóa nét</Text>
            </Pressable>
            <Pressable style={[styles.bigBtn, styles.primaryBtn]} onPress={startSimulation}>
              <Text style={styles.bigBtnText}>▶ Thả Bíp lăn!</Text>
            </Pressable>
          </>
        )}

        {level.mode === 'reflex-puzzle' && status === 'planning' && (
          <Pressable style={[styles.bigBtn, styles.primaryBtn, { flex: 1 }]} onPress={startSimulation}>
            <Text style={styles.bigBtnText}>▶ Bắt đầu lăn!</Text>
          </Pressable>
        )}

        {level.mode === 'reflex-puzzle' && status === 'running' && (
          <Pressable style={[styles.bigBtn, styles.bounceBtn, { flex: 1 }]} onPress={handleBounceBoost}>
            <Text style={styles.bounceBtnText}>⚡ NHÚN LÒ XO!</Text>
          </Pressable>
        )}

        {level.mode === 'draw' && status === 'running' && (
          <Pressable style={[styles.bigBtn, styles.secondaryBtn, { flex: 1 }]} onPress={handleRetry}>
            <Text style={styles.bigBtnText}>🔄 Dừng & Vẽ lại</Text>
          </Pressable>
        )}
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
  titleBox: { flex: 1, alignItems: 'center' },
  levelBadge: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  levelTitle: { fontSize: 17, fontWeight: '900', color: '#1E293B' },
  starHud: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  starHudText: { fontWeight: '900', color: '#B45309', fontSize: 15 },
  promptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FDE68A',
    gap: 10,
  },
  promptText: { flex: 1, fontSize: 14, fontWeight: '700', color: '#334155' },
  inkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  inkLabel: { fontSize: 13, fontWeight: '800', color: '#475569' },
  inkTrack: {
    flex: 1,
    height: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 99,
    overflow: 'hidden',
  },
  inkFill: { height: '100%', backgroundColor: '#FF8A3D', borderRadius: 99 },
  inkPct: { fontSize: 13, fontWeight: '800', color: '#EA580C', width: 38, textAlign: 'right' },
  stageWrapper: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    backgroundColor: '#FFFDF5',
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
  overlayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    borderWidth: 3,
    borderColor: '#FDE047',
    gap: 10,
  },
  overlayTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  overlayStars: { fontSize: 34, letterSpacing: 6 },
  overlayActions: { flexDirection: 'row', gap: 10, marginTop: 6, width: '100%' },
  controls: { flexDirection: 'row', gap: 12, paddingBottom: 4 },
  bigBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 3,
    borderColor: '#1E293B',
  },
  primaryBtn: { backgroundColor: '#4ADE80' },
  secondaryBtn: { backgroundColor: '#FDE047' },
  clearBtn: { backgroundColor: '#F1F5F9' },
  bounceBtn: { backgroundColor: '#FFD93D' },
  bigBtnText: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  bounceBtnText: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
});
