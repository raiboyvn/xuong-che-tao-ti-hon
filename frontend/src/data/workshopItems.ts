import type { WorkshopItem } from '../types/game';

export const WORKSHOP_ITEMS: WorkshopItem[] = [
  { id: 'color-sky', type: 'color', label: 'Xanh Mây', value: '#4D96FF', cost: 0, emoji: '🔵' },
  { id: 'color-orange', type: 'color', label: 'Cam Năng Lượng', value: '#FF8A3D', cost: 2, emoji: '🟠' },
  { id: 'color-mint', type: 'color', label: 'Xanh Bạc Hà', value: '#2EC4B6', cost: 3, emoji: '🟢' },
  { id: 'color-pink', type: 'color', label: 'Hồng Kẹo Bông', value: '#FF5D8F', cost: 5, emoji: '🩷' },
  { id: 'color-purple', type: 'color', label: 'Tím Vũ Trụ', value: '#9B5DE5', cost: 7, emoji: '🟣' },

  { id: 'hat-none', type: 'hat', label: 'Không Mũ', value: 'none', cost: 0, emoji: '✨' },
  { id: 'hat-antenna', type: 'hat', label: 'Ăng-ten Robot', value: 'antenna', cost: 1, emoji: '📡' },
  { id: 'hat-propeller', type: 'hat', label: 'Mũ Chong Chóng', value: 'propeller', cost: 3, emoji: '🧢' },
  { id: 'hat-crown', type: 'hat', label: 'Vương Miện Sao', value: 'crown', cost: 6, emoji: '👑' },
  { id: 'hat-wizard', type: 'hat', label: 'Mũ Phù Thủy', value: 'wizard', cost: 9, emoji: '🧙' },
];
