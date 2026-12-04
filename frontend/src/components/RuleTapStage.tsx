import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
import { MascotStyle } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import {
  computeRuleTapStars,
  generateRuleBoard,
  RuleTile,
  TAP_RULES,
} from '../utils/ruleTapLogic';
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

const ROUND_DURATION = 35;

export const RuleTapStage: React.FC<Props> = ({
  mascotStyle,
  bestScore,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [score, setScore] = useState(0);
  const [ruleIdx, setRuleIdx] = useState(0);
  const [board, setBoard] = useState<RuleTile[]>(() => generateRuleBoard(TAP_RULES[0]));
  const [feedback, setFeedback] = useState<'none' | 'good' | 'oops'>('none');

  const scoreRef = useRef(0);
  const currentRule = TAP_RULES[ruleIdx % TAP_RULES.length];

  useEffect(() => {
    if (!started || finished) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFinished(true);
          const stars = computeRuleTapStars(scoreRef.current);
          triggerHaptic(hapticsEnabled, 'success');
          playSound(soundEnabled, 'win');
          onComplete(scoreRef.current, stars);
          return 0;
        }
        // Switch rule every 9 seconds to keep kids alert & thinking fast!
        if ((ROUND_DURATION - (prev - 1)) % 9 === 0) {
          setRuleIdx((r) => {
            const nextIdx = (r + 1) % TAP_RULES.length;
            setBoard(generateRuleBoard(TAP_RULES[nextIdx]));
            return nextIdx;
          });
          playSound(soundEnabled, 'bounce');
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [started, finished]);

  const startGame = () => {
    const startRule = Math.floor(Math.random() * TAP_RULES.length);
    scoreRef.current = 0;
    setScore(0);
    setRuleIdx(startRule);
    setBoard(generateRuleBoard(TAP_RULES[startRule]));
    setTimeLeft(ROUND_DURATION);
    setFeedback('none');
    setFinished(false);
    setStarted(true);
    playSound(soundEnabled, 'tap');
  };

  const handleTilePress = (tile: RuleTile) => {
    if (!started || finished) return;

    if (currentRule.matches(tile)) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setFeedback('good');
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'star');
      setBoard(generateRuleBoard(currentRule));
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 1);
      setScore(scoreRef.current);
      setFeedback('oops');
      triggerHaptic(hapticsEnabled, 'warning');
      playSound(soundEnabled, 'zap');
    }
  };

  const renderShape = (tile: RuleTile) => (
    <Svg width={54} height={54} viewBox="0 0 60 60">
      {tile.shape === 'circle' && (
        <Circle cx="30" cy="30" r="24" fill={tile.colorHex} stroke="#1E293B" strokeWidth="3.5" />
      )}
      {tile.shape === 'square' && (
        <Rect x="7" y="7" width="46" height="46" rx="10" fill={tile.colorHex} stroke="#1E293B" strokeWidth="3.5" />
      )}
      {tile.shape === 'triangle' && (
        <Polygon points="30,6 54,52 6,52" fill={tile.colorHex} stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {tile.shape === 'star' && (
        <Polygon
          points="30,4 38,20 56,22 42,34 46,52 30,43 14,52 18,34 4,22 22,20"
          fill={tile.colorHex}
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={styles.pill}>
          <Text style={styles.pillText}>⏱ {timeLeft}s</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
          <Text style={[styles.pillText, { color: '#B45309' }]}>
            ⚡ {score} (🏆 {Math.max(bestScore, score)})
          </Text>
        </View>
      </View>

      {/* Dynamic Rule Banner */}
      <View
        style={[
          styles.ruleBanner,
          feedback === 'good' && { borderColor: '#22C55E', backgroundColor: '#F0FDF4' },
          feedback === 'oops' && { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
        ]}
      >
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={feedback === 'oops' ? 'encourage' : feedback === 'good' ? 'celebrate' : 'curious'}
          size={46}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.ruleLabel}>LUẬT HIỆN TẠI (Đổi sau mỗi 9 giây):</Text>
          <Text style={styles.ruleText}>{currentRule.prompt}</Text>
        </View>
      </View>

      {/* 3x3 Grid */}
      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {board.map((tile) => (
            <Pressable
              key={tile.id}
              style={styles.tileBtn}
              onPress={() => handleTilePress(tile)}
              disabled={!started || finished}
            >
              <View style={styles.shapeHolder}>
                {renderShape(tile)}
                <Text style={styles.tileNumber}>{tile.number}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        {!started && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="happy" size={82} />
              <Text style={styles.cardTitle}>Chạm Nhanh Theo Luật ⚡</Text>
              <Text style={styles.cardDesc}>
                Đọc thật nhanh luật ở khung trên rồi chạm đúng hình/màu/số trong 35 giây! Luật sẽ đổi bất ngờ đấy nhé!
              </Text>
              <Pressable style={styles.startBtn} onPress={startGame}>
                <Text style={styles.startBtnText}>▶ Bắt đầu ngay!</Text>
              </Pressable>
            </View>
          </View>
        )}

        {finished && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={82} />
              <Text style={styles.cardTitle}>Hết giờ! Bé đạt {score} điểm 🎉</Text>
              <Text style={styles.starsBig}>
                {'⭐'.repeat(Math.max(1, computeRuleTapStars(score)))}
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  backBtnText: { fontWeight: '800', color: '#334155', fontSize: 14 },
  pill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#93C5FD',
  },
  pillText: { fontWeight: '900', fontSize: 15, color: '#1D4ED8' },
  ruleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#F59E0B',
    gap: 10,
  },
  ruleLabel: { fontSize: 11, fontWeight: '800', color: '#64748B' },
  ruleText: { fontSize: 17, fontWeight: '900', color: '#0F172A', marginTop: 2 },
  gridWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  grid: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    alignContent: 'center',
  },
  tileBtn: {
    width: '30.5%',
    height: '30.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shapeHolder: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  tileNumber: {
    position: 'absolute',
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: '#1E293B',
    textShadowRadius: 3,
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
    borderRadius: 26,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    gap: 10,
    borderWidth: 3,
    borderColor: '#F59E0B',
  },
  cardTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  cardDesc: { fontSize: 14, color: '#475569', textAlign: 'center', fontWeight: '600' },
  starsBig: { fontSize: 32, letterSpacing: 6 },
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
});
