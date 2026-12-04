import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PIXEL_PALETTE, PIXEL_TEMPLATES, PixelTemplate } from '../data/pixelTemplates';
import { MascotStyle, SavedPixelArt } from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { playSound } from '../utils/sound';
import { MascotAvatar } from './MascotAvatar';

interface Props {
  mascotStyle: MascotStyle;
  savedArts: SavedPixelArt[];
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onSaveArt: (art: SavedPixelArt, earnedStar: boolean) => void;
  onBack: () => void;
}

const EMPTY_GRID = (): string[] => Array.from({ length: 64 }, () => '');

export const PixelArtStage: React.FC<Props> = ({
  mascotStyle,
  savedArts,
  hapticsEnabled,
  soundEnabled,
  onSaveArt,
  onBack,
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<PixelTemplate | null>(PIXEL_TEMPLATES[0]);
  const [grid, setGrid] = useState<string[]>(EMPTY_GRID);
  const [selectedColor, setSelectedColor] = useState<string>(PIXEL_PALETTE[0].hex);
  const [justSaved, setJustSaved] = useState(false);

  const matchPercent = useMemo(() => {
    if (!selectedTemplate) return 0;
    let targetCount = 0;
    let matchedCount = 0;
    for (let i = 0; i < 64; i++) {
      if (selectedTemplate.cells[i]) {
        targetCount++;
        if (grid[i] === selectedTemplate.cells[i]) matchedCount++;
      }
    }
    if (targetCount === 0) return 0;
    return Math.round((matchedCount / targetCount) * 100);
  }, [selectedTemplate, grid]);

  const paintedCount = useMemo(() => grid.filter((c) => c !== '').length, [grid]);

  const handleSelectMode = (tpl: PixelTemplate | null) => {
    setSelectedTemplate(tpl);
    setGrid(EMPTY_GRID());
    setJustSaved(false);
    playSound(soundEnabled, 'tap');
  };

  const handleCellPress = (idx: number) => {
    const next = [...grid];
    next[idx] = next[idx] === selectedColor ? '' : selectedColor;
    setGrid(next);
    setJustSaved(false);
    triggerHaptic(hapticsEnabled, 'light');
    playSound(soundEnabled, 'draw');
  };

  const handleSave = () => {
    if (paintedCount < 4) {
      playSound(soundEnabled, 'retry');
      return;
    }
    const art: SavedPixelArt = {
      id: `art-${Date.now()}`,
      title: selectedTemplate ? `${selectedTemplate.emoji} ${selectedTemplate.title}` : `🎨 Tranh #${savedArts.length + 1}`,
      grid: [...grid],
    };
    const earnedStar = selectedTemplate ? matchPercent >= 75 : paintedCount >= 12;
    onSaveArt(art, earnedStar);
    setJustSaved(true);
    triggerHaptic(hapticsEnabled, 'success');
    playSound(soundEnabled, earnedStar ? 'win' : 'star');
  };

  const handleLoadArt = (art: SavedPixelArt) => {
    setSelectedTemplate(null);
    setGrid([...art.grid]);
    setJustSaved(false);
    playSound(soundEnabled, 'tap');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>◀ Bản đồ</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.badge}>🎨 Xưởng Vẽ Pixel 8×8</Text>
          <Text style={styles.title}>
            {selectedTemplate ? `Mẫu: ${selectedTemplate.title} (${matchPercent}%)` : 'Vẽ Tự Do Sáng Tạo'}
          </Text>
        </View>
        <Pressable style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>💾 Lưu</Text>
        </Pressable>
      </View>

      {/* Template Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tplWrap}
        contentContainerStyle={styles.tplRow}
      >
        <Pressable
          style={[styles.tplPill, selectedTemplate === null && styles.tplPillActive]}
          onPress={() => handleSelectMode(null)}
        >
          <Text style={[styles.tplText, selectedTemplate === null && styles.tplTextActive]}>
            ✨ Tự Do
          </Text>
        </Pressable>
        {PIXEL_TEMPLATES.map((tpl) => {
          const active = selectedTemplate?.id === tpl.id;
          return (
            <Pressable
              key={tpl.id}
              style={[styles.tplPill, active && styles.tplPillActive]}
              onPress={() => handleSelectMode(tpl)}
            >
              <Text style={[styles.tplText, active && styles.tplTextActive]}>
                {tpl.emoji} {tpl.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Mascot Status */}
      <View style={styles.guideBar}>
        <MascotAvatar
          styleConfig={mascotStyle}
          expression={justSaved || matchPercent >= 100 ? 'celebrate' : 'happy'}
          size={40}
        />
        <Text style={styles.guideText}>
          {justSaved
            ? 'Đã lưu tranh vào Bộ Sưu Tập của bé rồi! 🎉'
            : selectedTemplate
              ? 'Chọn màu bên dưới rồi chạm các ô mờ để tô giống mẫu (đạt 75%+ rồi bấm Lưu để nhận ⭐)!'
              : 'Bé hãy chọn màu và tự vẽ bức tranh pixel thật đẹp rồi bấm 💾 Lưu nhé!'}
        </Text>
      </View>

      {/* 8x8 Canvas */}
      <View style={styles.canvasWrap}>
        <View style={styles.canvas}>
          {Array.from({ length: 8 }, (_, r) => (
            <View key={`row-${r}`} style={styles.pixelRow}>
              {Array.from({ length: 8 }, (_, c) => {
                const idx = r * 8 + c;
                const painted = grid[idx];
                const guide = selectedTemplate?.cells[idx] ?? '';
                return (
                  <Pressable
                    key={`px-${idx}`}
                    style={[
                      styles.pixelCell,
                      painted
                        ? { backgroundColor: painted }
                        : guide
                          ? { backgroundColor: `${guide}38` }
                          : null,
                    ]}
                    onPress={() => handleCellPress(idx)}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* Color Palette */}
      <View style={styles.paletteRow}>
        {PIXEL_PALETTE.map((c) => {
          const active = selectedColor === c.hex;
          return (
            <Pressable
              key={c.key}
              style={[
                styles.swatch,
                { backgroundColor: c.hex },
                active && styles.swatchActive,
              ]}
              onPress={() => {
                setSelectedColor(c.hex);
                playSound(soundEnabled, 'tap');
              }}
              accessibilityLabel={c.label}
            />
          );
        })}
        <Pressable
          style={[styles.swatch, styles.eraser, selectedColor === '' && styles.swatchActive]}
          onPress={() => {
            setSelectedColor('');
            playSound(soundEnabled, 'tap');
          }}
          accessibilityLabel="Tẩy"
        >
          <Text style={{ fontSize: 16 }}>🧽</Text>
        </Pressable>
      </View>

      {/* Actions & Saved Mini Gallery */}
      <View style={styles.footer}>
        <Pressable
          style={styles.clearBtn}
          onPress={() => {
            setGrid(EMPTY_GRID());
            setJustSaved(false);
            playSound(soundEnabled, 'tap');
          }}
        >
          <Text style={styles.clearBtnText}>🧹 Xóa hết</Text>
        </Pressable>

        {savedArts.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {savedArts.slice(-4).map((art) => (
              <Pressable key={art.id} style={styles.galleryChip} onPress={() => handleLoadArt(art)}>
                <Text style={styles.galleryText}>{art.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  backBtnText: { fontWeight: '800', color: '#334155', fontSize: 13.5 },
  badge: { fontSize: 11.5, fontWeight: '800', color: '#64748B' },
  title: { fontSize: 15.5, fontWeight: '900', color: '#1E293B' },
  saveBtn: {
    backgroundColor: '#4ADE80',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1E293B',
  },
  saveBtnText: { fontWeight: '900', color: '#1E293B', fontSize: 14 },
  tplWrap: { flexGrow: 0, flexShrink: 0, height: 42 },
  tplRow: { gap: 8, alignItems: 'center' },
  tplPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  tplPillActive: { backgroundColor: '#EC4899', borderColor: '#1E293B' },
  tplText: { fontSize: 12.5, fontWeight: '800', color: '#334155' },
  tplTextActive: { color: '#FFFFFF' },
  guideBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 9,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FBCFE8',
    gap: 8,
  },
  guideText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: '#334155' },
  canvasWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  canvas: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 8,
    borderWidth: 3,
    borderColor: '#CBD5E1',
    gap: 3,
  },
  pixelRow: { flex: 1, flexDirection: 'row', gap: 3 },
  pixelCell: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paletteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchActive: {
    borderWidth: 3.5,
    borderColor: '#1E293B',
    transform: [{ scale: 1.12 }],
  },
  eraser: { backgroundColor: '#F1F5F9' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clearBtn: {
    backgroundColor: '#FDE047',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1E293B',
  },
  clearBtnText: { fontWeight: '900', fontSize: 13.5, color: '#1E293B' },
  galleryChip: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#A78BFA',
  },
  galleryText: { fontSize: 12, fontWeight: '800', color: '#5B21B6' },
});
