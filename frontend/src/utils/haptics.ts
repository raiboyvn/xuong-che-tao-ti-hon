import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function triggerHaptic(
  enabled: boolean,
  style: 'light' | 'medium' | 'success' | 'warning' = 'light'
): void {
  if (!enabled || Platform.OS === 'web') {
    return;
  }
  try {
    if (style === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (style === 'warning') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (style === 'medium') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Ignore haptic errors on emulators without vibration support
  }
}
