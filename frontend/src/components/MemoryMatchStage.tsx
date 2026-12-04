import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MascotStyle } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  mascotStyle: MascotStyle;
  bestMoves: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onComplete: (moves: number, starsEarned: number) => void;
  onBack: () => void;
}

interface MemoryCard {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const SYMBOLS = ['🚀', '🦕', '🤖', '🦄', '🌈', '⭐', '🍕', '🎈'];

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...SYMBOLS, ...SYMBOLS];
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled.map((emoji, idx) => ({
    id: idx,
    emoji,
    flipped: false,
    matched: false,
  }));
}

export function computeMemoryStars(moves: number): number {
  if (moves <= 14) return 3;
  if (moves <= 20) return 2;
  return 1;
}

export const MemoryMatchStage: React.FC<Props> = ({
  mascotStyle,
  bestMoves,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onBack,
}) => {
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [firstIdx, setFirstIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const lockedRef = useRef(false);

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  const restart = () => {
    lockedRef.current = false;
    setCards(createShuffledDeck());
    setFirstIdx(null);
    setMoves(0);
    setWon(false);
    playSound(soundEnabled, 'tap');
  };

  const handlePress = (idx: number) => {
    if (won || lockedRef.current) return;
    const clicked = cards[idx];
    if (clicked.flipped || clicked.matched) return;

    const next = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(next);
    triggerHaptic(hapticsEnabled, 'light');
    playSound(soundEnabled, 'tap');

    if (firstIdx === null) {
      setFirstIdx(idx);
      return;
    }

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    const firstCard = next[firstIdx];

    if (firstCard.emoji === clicked.emoji) {
      const matched = next.map((c, i) =>
        i === firstIdx || i === idx ? { ...c, matched: true } : c
      );
      setCards(matched);
      setFirstIdx(null);

      const allDone = matched.every((c) => c.matched);
      if (allDone) {
        setWon(true);
        const earned = computeMemoryStars(nextMoves);
        triggerHaptic(hapticsEnabled, 'success');
        playSound(soundEnabled, 'win');
        onComplete(nextMoves, earned);
      } else {
        triggerHaptic(hapticsEnabled, 'medium');
        playSound(soundEnabled, 'star');
      }
    } else {
      lockedRef.current = true;
      const prevFirst = firstIdx;
      setFirstIdx(null);
      setTimeout(() => {
        setCards((cur) =>
          cur.map((c, i) => (i === prevFirst || i === idx ? { ...c, flipped: false } : c))
        );
        lockedRef.current = false;
      }, 650);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🃏 Lật Thẻ Siêu Trí Nhớ</Text>
          <Text style={styles.title}>
            Lượt: {moves} {bestMoves > 0 ? `• 🏆 ${bestMoves}` : ''}
          </Text>
        </View>
        <View style={styles.pairPill}>
          <Text style={styles.pairText}>{matchedPairs}/8</Text>
        </View>
      </View>

      <View style={styles.guideBar}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={won ? 'celebrate' : 'happy'}
          size={42}
        />
        <Text style={styles.guideText}>
          {won
            ? `Siêu trí nhớ! Bé tìm đủ 8 cặp trong ${moves} lượt! 🎉`
            : 'Lật từng đôi thẻ để tìm 8 cặp hình giống nhau! Dưới 14 lượt đạt 3 ⭐!'}
        </Text>
      </View>

      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {cards.map((card, idx) => (
            <Pressable
              key={card.id}
              style={[
                styles.cardTile,
                card.flipped && styles.cardFlipped,
                card.matched && styles.cardMatched,
              ]}
              onPress={() => handlePress(idx)}
            >
              <Text style={styles.cardEmoji}>
                {card.flipped || card.matched ? card.emoji : '❓'}
              </Text>
            </Pressable>
          ))}
        </View>

        {won && (
          <View style={styles.overlay}>
            <View style={styles.winCard}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={78} />
              <Text style={styles.winTitle}>Hoàn thành trong {moves} lượt! 🎉</Text>
              <Text style={styles.starsBig}>
                {'⭐'.repeat(computeMemoryStars(moves))}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                <Pressable style={[styles.bigBtn, { backgroundColor: '#FDE047' }]} onPress={restart}>
                  <Text style={styles.bigBtnText}>🔄 Chơi lại</Text>
                </Pressable>
                <Pressable style={[styles.bigBtn, { backgroundColor: '#4ADE80' }]} onPress={onBack}>
                  <Text style={styles.bigBtnText}>🗺️ Bản đồ</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>

      <Pressable style={styles.resetBtn} onPress={restart}>
        <Text style={styles.resetBtnText}>🔀 Xáo thẻ chơi lại</Text>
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
  pairPill: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#8B5CF6',
  },
  pairText: { fontWeight: '900', color: '#6D28D9', fontSize: 15 },
  guideBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#DDD6FE',
    gap: 10,
  },
  guideText: { flex: 1, fontSize: 13, fontWeight: '800', color: '#334155' },
  gridWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  grid: {
    width: '100%',
    maxWidth: 355,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    alignContent: 'center',
  },
  cardTile: {
    width: '22.8%',
    height: '22.8%',
    backgroundColor: '#60A5FA',
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFlipped: { backgroundColor: '#FFFFFF' },
  cardMatched: { backgroundColor: '#DCFCE7', borderColor: '#22C55E' },
  cardEmoji: { fontSize: 32 },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  winCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    maxWidth: 315,
    gap: 10,
    borderWidth: 3,
    borderColor: '#A78BFA',
  },
  winTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  starsBig: { fontSize: 30, letterSpacing: 6 },
  bigBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBtnText: { fontSize: 15, fontWeight: '900', color: '#1E293B' },
  resetBtn: {
    minHeight: 52,
    backgroundColor: '#FDE047',
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: { fontSize: 15.5, fontWeight: '900', color: '#1E293B' },
});
