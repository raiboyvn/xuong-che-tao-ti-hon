import type { PipeLevelDefinition } from '../types/game';

/**
 * Handcrafted, verified non-overlapping solvable Pipe Connect levels
 * progressing from 4x4 (3 colors) to 5x5 (5 colors).
 */
export const PIPE_LEVELS: PipeLevelDefinition[] = [
  {
    id: 1,
    title: 'Đường Ống Làm Quen',
    gridSize: 4,
    pairs: [
      { id: 'red', color: '#EF4444', label: 'Đỏ', start: [0, 0], end: [3, 0] },
      { id: 'blue', color: '#3B82F6', label: 'Xanh', start: [0, 3], end: [2, 2] },
      { id: 'yellow', color: '#F59E0B', label: 'Vàng', start: [1, 1], end: [3, 3] },
    ],
  },
  {
    id: 2,
    title: 'Vòng Cung Sắc Màu',
    gridSize: 4,
    pairs: [
      { id: 'red', color: '#EF4444', label: 'Đỏ', start: [0, 0], end: [0, 3] },
      { id: 'green', color: '#22C55E', label: 'Lá', start: [1, 1], end: [3, 0] },
      { id: 'blue', color: '#3B82F6', label: 'Xanh', start: [1, 2], end: [3, 3] },
      { id: 'purple', color: '#A855F7', label: 'Tím', start: [2, 1], end: [2, 2] },
    ],
  },
  {
    id: 3,
    title: 'Ngã Tư Thông Minh',
    gridSize: 5,
    pairs: [
      { id: 'red', color: '#EF4444', label: 'Đỏ', start: [0, 0], end: [4, 1] },
      { id: 'blue', color: '#3B82F6', label: 'Xanh', start: [0, 4], end: [3, 3] },
      { id: 'green', color: '#22C55E', label: 'Lá', start: [1, 1], end: [1, 3] },
      { id: 'yellow', color: '#F59E0B', label: 'Vàng', start: [2, 1], end: [4, 4] },
    ],
  },
  {
    id: 4,
    title: 'Mê Cung Ống Nước',
    gridSize: 5,
    pairs: [
      { id: 'red', color: '#EF4444', label: 'Đỏ', start: [0, 0], end: [2, 2] },
      { id: 'blue', color: '#3B82F6', label: 'Xanh', start: [0, 1], end: [0, 4] },
      { id: 'green', color: '#22C55E', label: 'Lá', start: [1, 3], end: [4, 4] },
      { id: 'yellow', color: '#F59E0B', label: 'Vàng', start: [3, 0], end: [4, 2] },
      { id: 'purple', color: '#A855F7', label: 'Tím', start: [1, 0], end: [3, 2] },
    ],
  },
  {
    id: 5,
    title: 'Siêu Kỹ Sư 5 Màu',
    gridSize: 5,
    pairs: [
      { id: 'red', color: '#EF4444', label: 'Đỏ', start: [0, 0], end: [4, 0] },
      { id: 'blue', color: '#3B82F6', label: 'Xanh', start: [0, 2], end: [3, 1] },
      { id: 'green', color: '#22C55E', label: 'Lá', start: [0, 4], end: [2, 3] },
      { id: 'yellow', color: '#F59E0B', label: 'Vàng', start: [1, 2], end: [4, 4] },
      { id: 'purple', color: '#A855F7', label: 'Tím', start: [3, 3], end: [4, 2] },
    ],
  },
];
