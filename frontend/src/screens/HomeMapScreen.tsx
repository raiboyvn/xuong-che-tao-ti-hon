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
  onOpenRuleTap: () => void;
  onOpenPixel: () => void;
  onOpenWorkshop: () => void;
  onOpenParents: () => void;
  onToggleSound: () => void;
}

type HubTab = 'physics' | 'pipe' | 'simon' | 'ruletap' | 'pixel';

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
  onOpenRuleTap,
  onOpenPixel,
  onOpenWorkshop,
  onOpenParents,
  onToggleSound,
}) => {
  const [activeHub, setActiveHub] = useState<HubTab>('physics');
  const [selectedWorld, setSelectedWorld] = useState<string>('Tất cả');

  const totalStars = getTotalStars(progress);
  const maxStars = LEVELS.length * 3 + PIPE_LEVELS.length * 3 + 9;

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
        <MascotAvatar styleConfig={progress.mascot} expression="happy" size={66} />
        <View style={{ flex: 1 }}>
          <Text style={styles.appTitle}>Xưởng Chế Tạo Tí Hon</Text>
          <Text style={styles.appSubtitle}>
            5 trò chơi tư duy, sáng tạo & phản xạ dùng chung sao ⭐ cho bé 6+!
          </Text>
        </View>
      </View>

      {/* 5-Game Hub Switcher — visible flex-wrap grid, never clipped */}
      <View style={styles.hubRow}>
        {[
          { id: 'physics' as HubTab, emoji: '🏗️', label: 'Vẽ & Lò Xo' },
          { id: 'pipe' as HubTab, emoji: '🧩', label: 'Nối Ống' },
          { id: 'simon' as HubTab, emoji: '🎵', label: 'Đèn Nhạc' },
          { id: 'ruletap' as HubTab, emoji: '⚡', label: 'Chạm Luật' },
          { id: 'pixel' as HubTab, emoji: '🎨', label: 'Vẽ Pixel' },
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

      {/* HUB 2: Pipe Connect Logic (5 levels) */}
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

      {/* HUB 3: Simon Musical Memory */}
      {activeHub === 'simon' && (
        <View style={styles.simonCard}>
          <Text style={styles.simonEmoji}>🎵🔴🔵🟡🟢</Text>
          <Text style={styles.simonTitle}>Nhớ Nhịp Đèn Nhạc</Text>
          <Text style={styles.simonDesc}>
            Lắng nghe giai điệu từ 4 nút màu phát sáng và bấm lặp lại đúng thứ tự! Rèn trí nhớ siêu phàm & phản xạ nhanh.
          </Text>
          <View style={styles.simonStats}>
            <Text style={styles.simonStatText}>🏆 Kỷ lục: Vòng {progress.simonBestRound ?? 0}</Text>
            <Text style={styles.simonStatText}>
              {'⭐'.repeat(progress.simonStars ?? 0)}
              {'☆'.repeat(3 - (progress.simonStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.simonPlayBtn} onPress={onOpenSimon}>
            <Text style={styles.simonPlayBtnText}>▶ Chơi Nhớ Đèn Nhạc!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 4: Rule Tap Quick Reflex */}
      {activeHub === 'ruletap' && (
        <View style={[styles.simonCard, { borderColor: '#F59E0B' }]}>
          <Text style={styles.simonEmoji}>⚡⭐🔵🔢</Text>
          <Text style={styles.simonTitle}>Chạm Nhanh Theo Luật</Text>
          <Text style={styles.simonDesc}>
            Chạm đúng hình, màu hoặc số theo luật đổi bất ngờ sau mỗi 9 giây! Luyện phản xạ siêu tốc và khả năng tập trung.
          </Text>
          <View style={styles.simonStats}>
            <Text style={styles.simonStatText}>🏆 Kỷ lục: {progress.ruleTapBestScore ?? 0} điểm</Text>
            <Text style={styles.simonStatText}>
              {'⭐'.repeat(progress.ruleTapStars ?? 0)}
              {'☆'.repeat(3 - (progress.ruleTapStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.simonPlayBtn} onPress={onOpenRuleTap}>
            <Text style={styles.simonPlayBtnText}>▶ Chơi Chạm Theo Luật!</Text>
          </Pressable>
        </View>
      )}

      {/* HUB 5: Pixel Art Studio */}
      {activeHub === 'pixel' && (
        <View style={[styles.simonCard, { borderColor: '#EC4899' }]}>
          <Text style={styles.simonEmoji}>🎨❤️🚀🦕🌈</Text>
          <Text style={styles.simonTitle}>Xưởng Vẽ Pixel Sáng Tạo</Text>
          <Text style={styles.simonDesc}>
            Tô màu theo 4 mẫu cực dễ thương (Trái Tim, Tên Lửa, Khủng Long, Cầu Vồng) hoặc tự do sáng tạo tranh 8×8 và lưu bộ sưu tập!
          </Text>
          <View style={styles.simonStats}>
            <Text style={styles.simonStatText}>
              🖼️ Đã lưu: {(progress.savedPixelArts ?? []).length} tranh
            </Text>
            <Text style={styles.simonStatText}>
              {'⭐'.repeat(progress.pixelStars ?? 0)}
              {'☆'.repeat(3 - (progress.pixelStars ?? 0))}
            </Text>
          </View>
          <Pressable style={styles.simonPlayBtn} onPress={onOpenPixel}>
            <Text style={styles.simonPlayBtnText}>▶ Mở Xưởng Vẽ Pixel!</Text>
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
    padding: 12,
    borderWidth: 3,
    borderColor: '#FDE047',
    gap: 10,
  },
  appTitle: { fontSize: 19, fontWeight: '900', color: '#1E293B' },
  appSubtitle: { fontSize: 12.5, fontWeight: '600', color: '#475569', marginTop: 2 },
  hubRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flexShrink: 0,
  },
  hubBtn: {
    flexGrow: 1,
    minWidth: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#CBD5E1',
    gap: 5,
  },
  hubBtnActive: {
    backgroundColor: '#FF8A3D',
    borderColor: '#1E293B',
  },
  hubEmoji: { fontSize: 16 },
  hubLabel: { fontSize: 12.5, fontWeight: '900', color: '#334155' },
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
  worldTabText: { fontSize: 12.5, fontWeight: '800', color: '#334155' },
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
    minHeight: 86,
  },
  levelNum: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#1E293B',
  },
  levelNumText: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  worldTag: { fontSize: 11.5, fontWeight: '800', color: '#64748B' },
  levelTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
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
  simonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    borderWidth: 3,
    borderColor: '#C4B5FD',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  simonEmoji: { fontSize: 32, letterSpacing: 4 },
  simonTitle: { fontSize: 22, fontWeight: '900', color: '#1E293B' },
  simonDesc: { fontSize: 14, color: '#475569', textAlign: 'center', fontWeight: '600', lineHeight: 20 },
  simonStats: {
    flexDirection: 'row',
    gap: 16,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  simonStatText: { fontSize: 15, fontWeight: '900', color: '#334155' },
  simonPlayBtn: {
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
  simonPlayBtnText: { fontSize: 18, fontWeight: '900', color: '#1E293B' },
});
