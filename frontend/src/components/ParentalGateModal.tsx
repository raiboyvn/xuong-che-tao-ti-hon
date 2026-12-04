import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { generateParentalChallenge, ParentalChallenge, verifyParentalAnswer } from '../utils/parentalGate';

interface Props {
  visible: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  onToggleHaptics: (val: boolean) => void;
  onToggleSound: (val: boolean) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const ParentalGateModal: React.FC<Props> = ({
  visible,
  hapticsEnabled,
  soundEnabled,
  onToggleHaptics,
  onToggleSound,
  onResetProgress,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [challenge, setChallenge] = useState<ParentalChallenge>(() => generateParentalChallenge());
  const [wrongMsg, setWrongMsg] = useState(false);

  useEffect(() => {
    if (visible) {
      setUnlocked(false);
      setWrongMsg(false);
      setChallenge(generateParentalChallenge());
    }
  }, [visible]);

  const handleSelect = (opt: number) => {
    if (verifyParentalAnswer(challenge, opt)) {
      setUnlocked(true);
      setWrongMsg(false);
    } else {
      setWrongMsg(true);
      setChallenge(generateParentalChallenge());
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {!unlocked ? (
            <>
              <Text style={styles.badge}>🔒 CỔNG PHỤ HUYNH</Text>
              <Text style={styles.title}>Dành riêng cho Người Lớn</Text>
              <Text style={styles.question}>{challenge.questionText}</Text>
              {wrongMsg && (
                <Text style={styles.error}>Chưa đúng, mời phụ huynh thử câu mới nhé!</Text>
              )}
              <View style={styles.grid}>
                {challenge.options.map((opt) => (
                  <Pressable key={opt} style={styles.optBtn} onPress={() => handleSelect(opt)}>
                    <Text style={styles.optText}>{opt}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.badge}>⚙️ CÀI ĐẶT PHỤ HUYNH</Text>
              <Text style={styles.title}>An Toàn & Quyền Riêng Tư</Text>

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Âm thanh hiệu ứng</Text>
                <Switch value={soundEnabled} onValueChange={onToggleSound} />
              </View>

              <View style={styles.row}>
                <Text style={styles.rowLabel}>Rung phản hồi (Haptics)</Text>
                <Switch value={hapticsEnabled} onValueChange={onToggleHaptics} />
              </View>

              <View style={styles.privacyBox}>
                <Text style={styles.privacyTitle}>🛡️ Cam kết COPPA & Google Play Families</Text>
                <Text style={styles.privacyBody}>
                  • Không thu thập dữ liệu cá nhân hay vị trí của trẻ.{'\n'}
                  • Không quảng cáo cá nhân hóa, không chat với người lạ.{'\n'}
                  • Mọi tiến trình chơi lưu hoàn toàn Offline trên thiết bị này.
                </Text>
              </View>

              <Pressable
                style={styles.resetBtn}
                onPress={() => {
                  onResetProgress();
                  onClose();
                }}
              >
                <Text style={styles.resetBtnText}>🗑️ Xóa toàn bộ tiến trình chơi</Text>
              </Pressable>
            </>
          )}

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Đóng</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 3,
    borderColor: '#CBD5E1',
    gap: 12,
  },
  badge: { fontSize: 12, fontWeight: '900', color: '#475569', textAlign: 'center' },
  title: { fontSize: 20, fontWeight: '900', color: '#1E293B', textAlign: 'center' },
  question: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    backgroundColor: '#F8FAFC',
    padding: 14,
    borderRadius: 16,
  },
  error: { color: '#DC2626', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  optBtn: {
    width: '45%',
    minHeight: 52,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#60A5FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optText: { fontSize: 20, fontWeight: '900', color: '#1D4ED8' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
  },
  rowLabel: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  privacyBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    gap: 4,
  },
  privacyTitle: { fontSize: 13, fontWeight: '900', color: '#166534' },
  privacyBody: { fontSize: 12.5, color: '#14532D', lineHeight: 19 },
  resetBtn: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
  },
  resetBtnText: { fontSize: 14, fontWeight: '800', color: '#B91C1C' },
  closeBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeBtnText: { fontSize: 15, fontWeight: '800', color: '#334155' },
});
