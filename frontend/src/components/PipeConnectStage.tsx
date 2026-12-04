import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MascotStyle, PipeLevelDefinition } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  level: PipeLevelDefinition;
  mascotStyle: MascotStyle;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onComplete: (starsEarned: number) => void;
  onNextLevel?: () => void;
  onBack: () => void;
}

type CellCoord = [number, number];

function sameCell(a: CellCoord, b: CellCoord): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function isAdjacent(a: CellCoord, b: CellCoord): boolean {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
}

export const PipeConnectStage: React.FC<Props> = ({
  level,
  mascotStyle,
  hapticsEnabled,
  soundEnabled,
  onComplete,
  onNextLevel,
  onBack,
}) => {
  const [paths, setPaths] = useState<Record<string, CellCoord[]>>({});
  const [activePairId, setActivePairId] = useState<string | null>(null);
  const [moves, setMoves] = useState<number>(0);
  const [won, setWon] = useState<boolean>(false);

  useEffect(() => {
    setPaths({});
    setActivePairId(null);
    setMoves(0);
    setWon(false);
  }, [level.id]);

  const pairMap = useMemo(() => {
    const map = new Map<string, (typeof level.pairs)[number]>();
    for (const p of level.pairs) map.set(p.id, p);
    return map;
  }, [level.pairs]);

  const isPairConnected = (pairId: string, currentPaths: Record<string, CellCoord[]>): boolean => {
    const pair = pairMap.get(pairId);
    const path = currentPaths[pairId];
    if (!pair || !path || path.length < 2) return false;
    const first = path[0];
    const last = path[path.length - 1];
    return (
      (sameCell(first, pair.start) && sameCell(last, pair.end)) ||
      (sameCell(first, pair.end) && sameCell(last, pair.start))
    );
  };

  const connectedCount = useMemo(
    () => level.pairs.filter((p) => isPairConnected(p.id, paths)).length,
    [level.pairs, paths]
  );

  const findEndpointPair = (r: number, c: number) =>
    level.pairs.find((p) => sameCell(p.start, [r, c]) || sameCell(p.end, [r, c]));

  const findOccupant = (r: number, c: number): string | null => {
    for (const [pid, cells] of Object.entries(paths)) {
      if (cells.some((cell) => sameCell(cell, [r, c]))) return pid;
    }
    return null;
  };

  const handleCellPress = (r: number, c: number) => {
    if (won) return;
    const coord: CellCoord = [r, c];
    const endpoint = findEndpointPair(r, c);

    // Case 1: Tapping an endpoint of a different color (or starting fresh)
    if (endpoint && (!activePairId || activePairId !== endpoint.id)) {
      const nextPaths = { ...paths, [endpoint.id]: [coord] };
      setPaths(nextPaths);
      setActivePairId(endpoint.id);
      setMoves((m) => m + 1);
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'tap');
      return;
    }

    if (!activePairId) return;

    const currentPath = paths[activePairId] ?? [];
    if (currentPath.length === 0) return;

    // Case 2: Tapping a cell already in the active path -> trim back to it
    const existingIdx = currentPath.findIndex((cell) => sameCell(cell, coord));
    if (existingIdx !== -1) {
      const trimmed = currentPath.slice(0, existingIdx + 1);
      setPaths({ ...paths, [activePairId]: trimmed });
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'tap');
      return;
    }

    // Case 3: Must be adjacent to the last cell in the active path
    const tail = currentPath[currentPath.length - 1];
    if (!isAdjacent(tail, coord)) {
      // If user tapped a non-adjacent cell belonging to another pipe, switch to it
      const occ = findOccupant(r, c);
      if (occ) {
        setActivePairId(occ);
        playSound(soundEnabled, 'tap');
      }
      return;
    }

    // Cannot step onto another color's endpoint
    if (endpoint && endpoint.id !== activePairId) {
      playSound(soundEnabled, 'retry');
      return;
    }

    // If stepping onto another pipe's middle cell, clear that crossed pipe cleanly
    const nextPaths: Record<string, CellCoord[]> = { ...paths };
    const occupant = findOccupant(r, c);
    if (occupant && occupant !== activePairId) {
      delete nextPaths[occupant];
    }

    const updatedPath = [...currentPath, coord];
    nextPaths[activePairId] = updatedPath;
    setPaths(nextPaths);
    setMoves((m) => m + 1);

    if (isPairConnected(activePairId, nextPaths)) {
      setActivePairId(null);
      triggerHaptic(hapticsEnabled, 'medium');

      const allConnected = level.pairs.every((p) => isPairConnected(p.id, nextPaths));
      if (allConnected) {
        setWon(true);
        const stars = moves <= level.gridSize * level.gridSize + 6 ? 3 : 2;
        triggerHaptic(hapticsEnabled, 'success');
        playSound(soundEnabled, 'win');
        onComplete(stars);
      } else {
        playSound(soundEnabled, 'star');
      }
    } else {
      triggerHaptic(hapticsEnabled, 'light');
      playSound(soundEnabled, 'draw');
    }
  };

  const handleReset = () => {
    setPaths({});
    setActivePairId(null);
    setMoves(0);
    setWon(false);
    playSound(soundEnabled, 'tap');
  };

  const rows = Array.from({ length: level.gridSize }, (_, i) => i);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🧩 Nối Ống Màu • Màn {level.id}</Text>
          <Text style={styles.title}>{level.title}</Text>
        </View>
        <View style={styles.progressPill}>
          <Text style={styles.progressText}>
            {connectedCount}/{level.pairs.length}
          </Text>
        </View>
      </View>

      {/* Mascot guide */}
      <View style={styles.guideCard}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={won ? 'celebrate' : activePairId ? 'happy' : 'curious'}
          size={44}
        />
        <Text style={styles.guideText}>
          {won
            ? 'Xuất sắc! Tất cả đường ống đã nối thông rồi! 🎉'
            : activePairId
              ? `Đang nối ống màu ${pairMap.get(activePairId)?.label ?? ''}: chạm từng ô kế bên tới chấm cùng màu!`
              : 'Chạm vào 1 chấm màu để bắt đầu nối đường ống không cắt nhau nhé!'}
        </Text>
      </View>

      {/* Interactive Grid */}
      <View style={styles.boardWrap}>
        <View style={styles.board}>
          {rows.map((r) => (
            <View key={`r-${r}`} style={styles.row}>
              {rows.map((c) => {
                const endpoint = findEndpointPair(r, c);
                const occupantId = findOccupant(r, c);
                const occPair = occupantId ? pairMap.get(occupantId) : null;
                const isActive = activePairId !== null && occupantId === activePairId;

                return (
                  <Pressable
                    key={`c-${r}-${c}`}
                    style={[
                      styles.cell,
                      occPair && { backgroundColor: `${occPair.color}28` },
                      isActive && { borderColor: occPair?.color ?? '#1E293B', borderWidth: 2.5 },
                    ]}
                    onPress={() => handleCellPress(r, c)}
                  >
                    {endpoint ? (
                      <View style={[styles.dot, { backgroundColor: endpoint.color }]}>
                        <View style={styles.dotShine} />
                      </View>
                    ) : occPair ? (
                      <View style={[styles.pipeNode, { backgroundColor: occPair.color }]} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        {won && (
          <View style={styles.overlay}>
            <View style={styles.winCard}>
              <MascotAvatar styleConfig={mascotStyle} expression="celebrate" size={82} />
              <Text style={styles.winTitle}>Hoàn thành Màn {level.id}! 🎉</Text>
              <Text style={styles.winStars}>⭐⭐⭐</Text>
              <View style={styles.winActions}>
                <Pressable style={[styles.bigBtn, styles.retryBtn]} onPress={handleReset}>
                  <Text style={styles.bigBtnText}>🔄 Chơi lại</Text>
                </Pressable>
                <Pressable
                  style={[styles.bigBtn, styles.nextBtn]}
                  onPress={onNextLevel ?? onBack}
                >
                  <Text style={styles.bigBtnText}>{onNextLevel ? '▶ Màn tiếp' : '🗺️ Bản đồ'}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Bottom controls */}
      <View style={styles.controls}>
        <Pressable style={[styles.bigBtn, styles.retryBtn]} onPress={handleReset}>
          <Text style={styles.bigBtnText}>🧹 Xóa nối lại</Text>
        </Pressable>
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
  title: { fontSize: 17, fontWeight: '900', color: '#1E293B' },
  progressPill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  progressText: { fontWeight: '900', color: '#1D4ED8', fontSize: 15 },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#BFDBFE',
    gap: 10,
  },
  guideText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: '#334155' },
  boardWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  board: {
    width: '100%',
    maxWidth: 370,
    aspectRatio: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 10,
    borderWidth: 3,
    borderColor: '#CBD5E1',
    gap: 6,
  },
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  cell: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: '68%',
    height: '68%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotShine: {
    width: '32%',
    height: '32%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ translateX: -4 }, { translateY: -4 }],
  },
  pipeNode: {
    width: '46%',
    height: '46%',
    borderRadius: 10,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  winCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    maxWidth: 310,
    borderWidth: 3,
    borderColor: '#FDE047',
    gap: 10,
  },
  winTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  winStars: { fontSize: 32, letterSpacing: 6 },
  winActions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
  controls: { flexDirection: 'row', gap: 10 },
  bigBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#1E293B',
  },
  retryBtn: { backgroundColor: '#FDE047' },
  nextBtn: { backgroundColor: '#4ADE80' },
  bigBtnText: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
});
