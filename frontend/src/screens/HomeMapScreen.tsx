import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LEVELS, WORLDS } from '../data/levels';
import { PIPE_LEVELS } from '../data/pipeLevels';
import { LevelDefinition, PipeLevelDefinition, PlayerProgress } from '../types/game';
import { getTotalStars } from '../utils/storage';
import { MascotAvatar } from '../components/MascotAvatar';

interface Props {
  progress: PlayerProgress;
  onSelectLevel: (level: LevelDefinition) => void;
  onSelectPipeLevel: (level: PipeLevelDefinition) => void;
  onOpenSimon: () => void;
  onOpenBlocks: () => void;
  onOpenRunner: () => void;
  onOpenWhack: () => void;
  onOpenMemory: () => void;
  onOpenWorkshop: () => void;
  onOpenParents: () => void;
  onToggleSound: () => void;
}

type HubTab = 'physics' | 'pipe' | 'simon' | 'blocks' | 'runner' | 'whack' | 'memory';

const MODE_LABELS: Record<LevelDefinition['mode'], string> = {
  draw: '✏️ Vẽ Vật Lý',
  'reflex-puzzle': '⚡ Phản Xạ Lò Xo',
  'speed-catch': '🌟 Mini-Game',
};

const WORLD_ICONS: Record<string, string> = {
  'Rừng Kẹo': '🍬',
  'Đảo Cơ Khí': '⚙️',
  'Vũ Trụ Bóng Bay': '🚀',
};

export const HomeMapScreen: React.FC<Props> = ({
  progress,
  onSelectLevel,
  onSelectPipeLevel,
  onOpenSimon,
  onOpenBlocks,
  onOpenRunner,
  onOpenWhack,
  onOpenMemory,
  onOpenWorkshop,
  onOpenParents,
  onToggleSound,
}) => {
  const [activeHub, setActiveHub] = useState<HubTab>('physics');
  const [selectedWorld, setSelectedWorld] = useState<string>('Tất cả');

  const totalStars = getTotalStars(progress);
  const maxStars = LEVELS.length * 3 + PIPE_LEVELS.length * 3 + 15;

  const visibleLevels =
    selectedWorld === 'Tất cả'
      ? LEVELS
      : LEVELS.filter((l) => l.worldName === selectedWorld);

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.starPill}>
          <Text style={styles.starText}>⭐ {totalStars} / {maxStars}</Text>
        </View>
        <View style={styles.topActions}>
          <Pressable style={styles.workshopBtn} onPress={onOpenWorkshop}>
            <Text style={styles.workshopBtnText}>🎨 Xưởng Bíp</Text>
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={onToggleSound}
            accessibilityLabel={progress.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            <Text style={styles.iconBtnText}>{progress.soundEnabled ? '🔊' : '🔇'}</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={onOpenParents} accessibilityLabel="Cổng phụ huynh">
            <Text style={styles.iconBtnText}>🔒</Text>
          </Pressable>
        </View>
      </View>

      {/* Hero Mascot Banner */}
      <View style={styles.heroCard}>
        <MascotAvatar styleConfig={progress.mascot} expression="happy" size={62} />
        <View style={{ flex: 1 }}>
          <Text style={styles.appTitle}>Xưởng Chế Tạo Tí Hon</Text>
          <Text style={styles.appSubtitle}>
            7 trò chơi tư duy, sáng tạo & phản xạ dùng chung sao ⭐ cho bé 6+!
          </Text>
        </View>
      </View>

      {/* 7-Game Hub Switcher — clean flex-wrap grid, never clipped */}
      <View style={styles.hubRow}>
        {[
          { id: 'physics' as HubTab, emoji: '🏗️', label: 'Vẽ & Lò Xo' },
          { id: 'blocks' as HubTab, emoji: '🧱', label: 'Xếp Khối' },
          { id: 'runner' as HubTab, emoji: '🏃', label: 'Bíp Nhảy' },
          { id: 'whack' as HubTab, emoji: '🔨', label: 'Đập Robot' },
          { id: 'pipe' as HubTab, emoji: '🧩', label: 'Nối Ống' },
          { id: 'memory' as HubTab, emoji: '🃏', label: 'Lật Thẻ' },
          { id: 'simon' as HubTab, emoji: '🎵', label: 'Đèn Nhạc' },
        ].map((tab) => {
          const active = activeHub === tab.id;
          return (
            <Pressable
              key={tab.id}
              style={[styles.hubBtn, active && styles.hubBtnActive]}
              onPress={() => setActiveHub(tab.id)}
            >
              <Text style={styles.hubEmoji}>{tab.emoji}</Text>
              <Text style={[styles.hubLabel, active && styles.hubLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* HUB 1: Physics & Reflex (15 levels) */}
      {activeHub === 'physics' && (
        <>
          <View style={styles.worldTabs}>
            {['Tất cả', ...WORLDS].map((world) => {
              const active = selectedWorld === world;
              return (
                <Pressable
                  key={world}
                  style={[styles.worldTab, active && styles.worldTabActive]}
                  onPress={() => setSelectedWorld(world)}
                >
                  <Text style={[styles.worldTabText, active && styles.worldTabTextActive]}>
                    {world === 'Tất cả' ? '🗺️ Tất cả (15)' : `${WORLD_ICONS[world] ?? ''} ${world}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView contentContainerStyle={styles.mapList} showsVerticalScrollIndicator={false}>
            {visibleLevels.map((level) => {
              const earned = progress.starsByLevel[level.id] ?? 0;
              return (
                <Pressable
                  key={level.id}
                  style={[styles.levelCard, { borderLeftColor: level.accentColor }]}
                  onPress={() => onSelectLevel(level)}
                >
                  <View style={[styles.levelNum, { backgroundColor: level.accentColor }]}>
                    <Text style={styles.levelNumText}>{level.id}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.worldTag}>
                      {WORLD_ICONS[level.worldName] ?? ''} {level.worldName} • {MODE_LABELS[level.mode]}
                    </Text>
                    <Text style={styles.levelTitle}>{level.title}</Text>
                    <Text style={styles.levelSub} numberOfLines={2}>
                      {level.subtitle}
                    </Text>
                  </View>
                  <View style={styles.starsCol}>
                    <Text style={styles.starsDisplay}>
                      {'⭐'.repeat(earned)}
                      {'☆'.repeat(3 - earned)}
                    </Text>
                    <Text style={styles.playTag}>CHƠI ▶</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}

      {/* HUB 2: Pipe Connect (5 levels) */}
      {activeHub === 'pipe' && (
        <ScrollView contentContainerStyle={styles.mapList} showsVerticalScrollIndicator={false}>
          {PIPE_LEVELS.map((pl) => {
            const earned = progress.pipeStarsByLevel?.[pl.id] ?? 0;
            return (
              <Pressable
                key={pl.id}
                style={[styles.levelCard, { borderLeftColor: '#3B82F6' }]}
                onPress={() => onSelectPipeLevel(pl)}
              >
                <View style={[styles.levelNum, { backgroundColor: '#3B82F6' }]}>
                  <Text style={styles.levelNumText}>{pl.id}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.worldTag}>
                    🧩 Lưới {pl.gridSize}×{pl.gridSize} • {pl.pairs.length} cặp màu
                  </Text>
                  <Text style={styles.levelTitle}>{pl.title}</Text>
                  <Text style={styles.levelSub}>
                    Nối các cặp chấm cùng màu sao cho đường ống không cắt nhau!
                  </Text>
                </View>
                <View style={styles.starsCol}>
                  <Text style={styles.starsDisplay}>
                    {'⭐'.repeat(earned)}
                    {'☆'.repeat(3 - earned)}
                  </Text>
                  <Text style={styles.playTag}>CHƠI ▶</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* HUB 3: Block Blast 8x8 */}
      {activeHub === 'blocks' && (
        <View style={[styles.featureCard, { borderColor: '#FF8A3D' }]}>
          <Text style={styles.featureEmoji}>🧱💥🔥</Text>
          <Text style={styles.featureTitle}>Xếp Khối Nổ Hàng 8×8</Text>
          <Text style={styles.featureDesc}>
            Đặt các khối màu vào bảng 8×8 để lấp đầy hàng ngang hoặc cột dọc là nổ tung ăn điểm combo! Cực cuốn & rèn tư duy không gian.
          </Text>
          <View style={styles.featureStats}>
            <Text style={styles.featureStatText}>🏆 Kỷ lục: {progress.blocksBestScore ?? 0} điểm</Text>
            <Text style={styles.featureStatText}>
              {'⭐'.repeat(progress.blocksStars ?? 0)}
              {'☆'.repeat(3 - (progress.blocksStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.featurePlayBtn} onPress={onOpenBlocks}>
            <Text style={styles.featurePlayBtnText}>▶ Chơi Xếp Khối 8×8!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 4: Runner Jump */}
      {activeHub === 'runner' && (
        <View style={[styles.featureCard, { borderColor: '#3B82F6' }]}>
          <Text style={styles.featureEmoji}>🏃⭐⬆️⚡</Text>
          <Text style={styles.featureTitle}>Bíp Nhảy Vượt Gai</Text>
          <Text style={styles.featureDesc}>
            Chạm màn hình nhảy đơn hoặc nhảy kép trên không để vượt chướng ngại vật, ăn sao bay lơ lửng và lập kỷ lục tốc độ!
          </Text>
          <View style={styles.featureStats}>
            <Text style={styles.featureStatText}>🏆 Kỷ lục: {progress.runnerBestScore ?? 0} điểm</Text>
            <Text style={styles.featureStatText}>
              {'⭐'.repeat(progress.runnerStars ?? 0)}
              {'☆'.repeat(3 - (progress.runnerStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.featurePlayBtn} onPress={onOpenRunner}>
            <Text style={styles.featurePlayBtnText}>▶ Chơi Bíp Nhảy!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 5: Whack-a-Bot */}
      {activeHub === 'whack' && (
        <View style={[styles.featureCard, { borderColor: '#F59E0B' }]}>
          <Text style={styles.featureEmoji}>🔨🤖🌟💣</Text>
          <Text style={styles.featureTitle}>Đập Robot Tinh Nghịch</Text>
          <Text style={styles.featureDesc}>
            30 giây phản xạ cực đã tay: đập robot xanh (+1), săn robot vàng (+3), né bom hẹn giờ (-2) để giữ chuỗi combo!
          </Text>
          <View style={styles.featureStats}>
            <Text style={styles.featureStatText}>🏆 Kỷ lục: {progress.whackBestScore ?? 0} điểm</Text>
            <Text style={styles.featureStatText}>
              {'⭐'.repeat(progress.whackStars ?? 0)}
              {'☆'.repeat(3 - (progress.whackStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.featurePlayBtn} onPress={onOpenWhack}>
            <Text style={styles.featurePlayBtnText}>▶ Chơi Đập Robot!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 6: Memory Match */}
      {activeHub === 'memory' && (
        <View style={[styles.featureCard, { borderColor: '#8B5CF6' }]}>
          <Text style={styles.featureEmoji}>🃏🚀🦕🦄</Text>
          <Text style={styles.featureTitle}>Lật Thẻ Siêu Trí Nhớ</Text>
          <Text style={styles.featureDesc}>
            Ghi nhớ vị trí và lật mở 8 cặp thẻ hình dễ thương trong ít lượt nhất! Hoàn thành dưới 14 lượt nhận đủ 3 ⭐.
          </Text>
          <View style={styles.featureStats}>
            <Text style={styles.featureStatText}>
              🏆 Tốt nhất: {progress.memoryBestMoves > 0 ? `${progress.memoryBestMoves} lượt` : 'Chưa có'}
            </Text>
            <Text style={styles.featureStatText}>
              {'⭐'.repeat(progress.memoryStars ?? 0)}
              {'☆'.repeat(3 - (progress.memoryStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.featurePlayBtn} onPress={onOpenMemory}>
            <Text style={styles.featurePlayBtnText}>▶ Chơi Lật Thẻ!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 7: Simon Musical Memory */}
      {activeHub === 'simon' && (
        <View style={[styles.featureCard, { borderColor: '#EC4899' }]}>
          <Text style={styles.featureEmoji}>🎵🔴🔵🟡🟢</Text>
          <Text style={styles.featureTitle}>Nhớ Nhịp Đèn Nhạc</Text>
          <Text style={styles.featureDesc}>
            Lắng nghe giai điệu từ 4 nút màu phát sáng và bấm lặp lại đúng thứ tự! Rèn trí nhớ ngắn hạn & phản xạ nhanh.
          </Text>
          <View style={styles.featureStats}>
            <Text style={styles.featureStatText}>🏆 Kỷ lục: Vòng {progress.simonBestRound ?? 0}</Text>
            <Text style={styles.featureStatText}>
              {'⭐'.repeat(progress.simonStars ?? 0)}
              {'☆'.repeat(3 - (progress.simonStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.featurePlayBtn} onPress={onOpenSimon}>
            <Text style={styles.featurePlayBtnText}>▶ Chơi Nhớ Đèn Nhạc!</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7', padding: 14, gap: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  starPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#F59E0B',
  },
  starText: { fontWeight: '900', color: '#B45309', fontSize: 15 },
  topActions: { flexDirection: 'row', gap: 6 },
  workshopBtn: {
    backgroundColor: '#C4B5FD',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#1E293B',
  },
  workshopBtnText: { fontWeight: '900', color: '#1E293B', fontSize: 13.5 },
  iconBtn: {
    backgroundColor: '#FFFFFF',
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: { fontSize: 18 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 11,
    borderWidth: 3,
    borderColor: '#FDE047',
    gap: 10,
  },
  appTitle: { fontSize: 18.5, fontWeight: '900', color: '#1E293B' },
  appSubtitle: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  hubRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flexShrink: 0,
  },
  hubBtn: {
    flexGrow: 1,
    minWidth: '22%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingVertical: 7,
    paddingHorizontal: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#CBD5E1',
    gap: 4,
  },
  hubBtnActive: {
    backgroundColor: '#FF8A3D',
    borderColor: '#1E293B',
  },
  hubEmoji: { fontSize: 15 },
  hubLabel: { fontSize: 12, fontWeight: '900', color: '#334155' },
  hubLabelActive: { color: '#FFFFFF' },
  worldTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flexShrink: 0,
  },
  worldTab: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  worldTabActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
  worldTabText: { fontSize: 12, fontWeight: '800', color: '#334155' },
  worldTabTextActive: { color: '#FFFFFF' },
  mapList: { gap: 10, paddingBottom: 24 },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    borderWidth: 2.5,
    borderColor: '#E2E8F0',
    borderLeftWidth: 8,
    gap: 10,
    minHeight: 84,
  },
  levelNum: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#1E293B',
  },
  levelNumText: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
  worldTag: { fontSize: 11, fontWeight: '800', color: '#64748B' },
  levelTitle: { fontSize: 15.5, fontWeight: '900', color: '#1E293B' },
  levelSub: { fontSize: 12, color: '#475569', fontWeight: '600' },
  starsCol: { alignItems: 'flex-end', gap: 6 },
  starsDisplay: { fontSize: 13.5, letterSpacing: 1 },
  playTag: {
    backgroundColor: '#4ADE80',
    color: '#1E293B',
    fontWeight: '900',
    fontSize: 11.5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    overflow: 'hidden',
  },
  featureCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    borderWidth: 3,
    borderColor: '#C4B5FD',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  featureEmoji: { fontSize: 32, letterSpacing: 4 },
  featureTitle: { fontSize: 21, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  featureDesc: { fontSize: 14, color: '#475569', textAlign: 'center', fontWeight: '600', lineHeight: 20 },
  featureStats: {
    flexDirection: 'row',
    gap: 16,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  featureStatText: { fontSize: 15, fontWeight: '900', color: '#334155' },
  featurePlayBtn: {
    width: '100%',
    minHeight: 56,
    backgroundColor: '#4ADE80',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  featurePlayBtnText: { fontSize: 17.5, fontWeight: '900', color: '#1E293B' },
});
