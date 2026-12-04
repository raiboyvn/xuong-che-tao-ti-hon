import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MascotStyle } from '../types/game';
import {
  BOARD_SIZE,
  BlockShape,
  canPlaceShape,
  computeBlockStars,
  createEmptyBoard,
  drawRandomTray,
  hasAnyValidMove,
  placeAndClear,
} from '../utils/blockBlastLogic';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  mascotStyle: MascotStyle;
  bestScore: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onScoreUpdate: (score: number, starsEarned: number) => void;
  onBack: () => void;
}

export const BlockBlastStage: React.FC<Props> = ({
  mascotStyle,
  bestScore,
  hapticsEnabled,
  soundEnabled,
  onScoreUpdate,
  onBack,
}) => {
  const [board, setBoard] = useState<(string | null)[][]>(() => createEmptyBoard());
  const [tray, setTray] = useState<(BlockShape | null)[]>(() => drawRandomTray(3));
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [comboBanner, setComboBanner] = useState<string>('');
  const [gameOver, setGameOver] = useState<boolean>(false);

  const selectedShape = tray[selectedIdx] ?? null;

  const handleRestart = () => {
    setBoard(createEmptyBoard());
    setTray(drawRandomTray(3));
    setSelectedIdx(0);
    setScore(0);
    setComboBanner('');
    setGameOver(false);
    playSound(soundEnabled, 'tap');
  };

  const handleCellPress = (r: number, c: number) => {
    if (gameOver || !selectedShape) return;

    if (!canPlaceShape(board, selectedShape, r, c)) {
      triggerHaptic(hapticsEnabled, 'warning');
      playSound(soundEnabled, 'retry');
      return;
    }

    const { nextBoard, linesCleared, pointsGained } = placeAndClear(board, selectedShape, r, c);
    const nextScore = score + pointsGained;
    setBoard(nextBoard);
    setScore(nextScore);

    const stars = computeBlockStars(nextScore);
    onScoreUpdate(nextScore, stars);

    if (linesCleared > 0) {
      setComboBanner(
        linesCleared >= 2 ? `🔥 COMBO x${linesCleared}! +${pointsGained}` : `💥 Nổ hàng! +${pointsGained}`
      );
      triggerHaptic(hapticsEnabled, 'success');
      playSound(soundEnabled, linesCleared >= 2 ? 'win' : 'star');
    } else {
      setComboBanner('');
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'draw');
    }

    const nextTray = tray.map((item, idx) => (idx === selectedIdx ? null : item));
    const allUsed = nextTray.every((item) => item === null);
    const finalTray: (BlockShape | null)[] = allUsed ? drawRandomTray(3) : nextTray;
    setTray(finalTray);

    const nextSelectable = finalTray.findIndex((item) => item !== null);
    setSelectedIdx(nextSelectable >= 0 ? nextSelectable : 0);

    if (!hasAnyValidMove(nextBoard, finalTray)) {
      setGameOver(true);
      triggerHaptic(hapticsEnabled, 'warning');
      playSound(soundEnabled, 'win');
    }
  };

  const renderMiniShape = (shape: BlockShape) => {
    const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1;
    const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1;
    const cellSet = new Set(shape.cells.map(([r, c]) => `${r},${c}`));
    return (
      <View style={{ gap: 2 }}>
        {Array.from({ length: maxR }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 2 }}>
            {Array.from({ length: maxC }, (_, c) => (
              <View
                key={c}
                style={{
                  width: 15,
                  height: 15,
                  borderRadius: 4,
                  backgroundColor: cellSet.has(`${r},${c}`) ? shape.color : 'transparent',
                  borderWidth: cellSet.has(`${r},${c}`) ? 1.5 : 0,
                  borderColor: '#1E293B',
                }}
              />
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🧱 Xếp Khối 8×8</Text>
          <Text style={styles.title}>
            Điểm: {score} • 🏆 {Math.max(bestScore, score)}
          </Text>
        </View>
        <View style={styles.starPill}>
          <Text style={styles.starText}>⭐ {computeBlockStars(Math.max(bestScore, score))}/3</Text>
        </View>
      </View>

      <View style={styles.guideBar}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={comboBanner ? 'celebrate' : gameOver ? 'encourage' : 'happy'}
          size={42}
        />
        <Text style={styles.guideText}>
          {comboBanner
            ? comboBanner
            : 'Chọn 1 khối bên dưới rồi chạm ô trên bảng 8×8 để đặt! Lấp đầy hàng ngang hoặc dọc là nổ tung!'}
        </Text>
      </View>

      {/* 8x8 Board */}
      <View style={styles.boardWrap}>
        <View style={styles.board}>
          {Array.from({ length: BOARD_SIZE }, (_, r) => (
            <View key={`r-${r}`} style={styles.row}>
              {Array.from({ length: BOARD_SIZE }, (_, c) => {
                const filled = board[r][c];
                return (
                  <Pressable
                    key={`c-${r}-${c}`}
                    style={[
                      styles.cell,
                      filled ? { backgroundColor: filled, borderColor: '#1E293B' } : null,
                    ]}
                    onPress={() => handleCellPress(r, c)}
                  />
                );
              })}
            </View>
          ))}
        </View>

        {gameOver && (
          <View style={styles.overlay}>
            <View style={styles.card}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={80} />
              <Text style={styles.cardTitle}>Hết chỗ xếp! Bé đạt {score} điểm 🎉</Text>
              <Text style={styles.starsBig}>
                {'⭐'.repeat(Math.max(1, computeBlockStars(score)))}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                <Pressable style={[styles.bigBtn, { backgroundColor: '#FDE047' }]} onPress={handleRestart}>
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

      {/* 3-Piece Tray */}
      <View style={styles.tray}>
        {tray.map((shape, idx) => {
          const active = idx === selectedIdx && shape !== null;
          return (
            <Pressable
              key={idx}
              style={[styles.traySlot, active && styles.traySlotActive]}
              onPress={() => {
                if (shape) {
                  setSelectedIdx(idx);
                  playSound(soundEnabled, 'tap');
                }
              }}
              disabled={!shape}
            >
              {shape ? renderMiniShape(shape) : <Text style={styles.usedText}>✓</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7', padding: 14, gap: 10 },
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
  guideBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 9,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FDE68A',
    gap: 8,
  },
  guideText: { flex: 1, fontSize: 12.5, fontWeight: '800', color: '#334155' },
  boardWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  board: {
    width: '100%',
    maxWidth: 345,
    aspectRatio: 1,
    backgroundColor: '#1E293B',
    borderRadius: 18,
    padding: 6,
    gap: 3,
  },
  row: { flex: 1, flexDirection: 'row', gap: 3 },
  cell: {
    flex: 1,
    backgroundColor: '#334155',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#475569',
  },
  tray: { flexDirection: 'row', gap: 10, height: 86 },
  traySlot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  traySlotActive: {
    borderColor: '#FF8A3D',
    borderWidth: 3.5,
    backgroundColor: '#FFF7ED',
    transform: [{ scale: 1.03 }],
  },
  usedText: { fontSize: 22, color: '#94A3B8', fontWeight: '900' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderRadius: 18,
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
    maxWidth: 310,
    gap: 10,
    borderWidth: 3,
    borderColor: '#FDE047',
  },
  cardTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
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
});
