import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WORKSHOP_ITEMS } from '../data/workshopItems';
import { MascotHat, PlayerProgress, WorkshopItem } from '../types/game';
import { getTotalStars } from '../utils/storage';
import { MascotAvatar } from '../components/MascotAvatar';

interface Props {
  progress: PlayerProgress;
  onSelectOrUnlock: (item: WorkshopItem) => void;
  onBack: () => void;
}

export const WorkshopScreen: React.FC<Props> = ({ progress, onSelectOrUnlock, onBack }) => {
  const totalStars = getTotalStars(progress);
  const colors = WORKSHOP_ITEMS.filter((i) => i.type === 'color');
  const hats = WORKSHOP_ITEMS.filter((i) => i.type === 'hat');

  const renderItem = (item: WorkshopItem) => {
    const unlocked = progress.unlockedItems.includes(item.id) || totalStars >= item.cost;
    const equipped =
      item.type === 'color'
        ? progress.mascot.color === item.value
        : progress.mascot.hat === (item.value as MascotHat);

    return (
      <Pressable
        key={item.id}
        style={[
          styles.itemCard,
          equipped && styles.itemEquipped,
          !unlocked && styles.itemLocked,
        ]}
        onPress={() => onSelectOrUnlock(item)}
      >
        <Text style={styles.emoji}>{item.emoji}</Text>
        <Text style={styles.itemLabel}>{item.label}</Text>
        <Text style={styles.itemMeta}>
          {equipped ? '✅ Đang đeo' : unlocked ? 'Chọn ngay' : `🔒 Cần ${item.cost} ⭐`}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <Text style={styles.title}>🎨 Xưởng Của Bíp</Text>
        <View style={styles.starPill}>
          <Text style={styles.starText}>⭐ {totalStars}</Text>
        </View>
      </View>

      <View style={styles.previewBox}>
        <MascotAvatar styleConfig={progress.mascot} expression="celebrate" size={120} />
        <Text style={styles.previewCaption}>Chơi thêm màn để mở khóa mũ & màu sắc mới nhé!</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>Màu Sắc Của Bíp</Text>
        <View style={styles.grid}>{colors.map(renderItem)}</View>

        <Text style={styles.sectionTitle}>Mũ Sáng Tạo</Text>
        <View style={styles.grid}>{hats.map(renderItem)}</View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7', padding: 14, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  backBtnText: { fontWeight: '800', color: '#334155', fontSize: 14 },
  title: { fontSize: 19, fontWeight: '900', color: '#1E293B' },
  starPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  starText: { fontWeight: '900', color: '#B45309', fontSize: 16 },
  previewBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FDE68A',
    gap: 6,
  },
  previewCaption: { fontSize: 13.5, fontWeight: '700', color: '#475569', textAlign: 'center' },
  scroll: { paddingBottom: 24, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#1E293B', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: {
    width: '47.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#CBD5E1',
    gap: 4,
  },
  itemEquipped: { borderColor: '#22C55E', backgroundColor: '#F0FDF4' },
  itemLocked: { opacity: 0.65, backgroundColor: '#F8FAFC' },
  emoji: { fontSize: 28 },
  itemLabel: { fontSize: 14, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
  itemMeta: { fontSize: 12, fontWeight: '800', color: '#64748B' },
});
