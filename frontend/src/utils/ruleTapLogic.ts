export type TileShape = 'circle' | 'square' | 'star' | 'triangle';
export type TileColorKey = 'red' | 'blue' | 'green' | 'yellow';

export interface RuleTile {
  id: number;
  shape: TileShape;
  colorKey: TileColorKey;
  colorHex: string;
  number: number; // 1..9
}

export interface TapRule {
  id: string;
  prompt: string;
  matches: (tile: RuleTile) => boolean;
}

export const TILE_COLORS: Record<TileColorKey, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#22C55E',
  yellow: '#F59E0B',
};

export const SHAPES: TileShape[] = ['circle', 'square', 'star', 'triangle'];
export const COLOR_KEYS: TileColorKey[] = ['red', 'blue', 'green', 'yellow'];

export const TAP_RULES: TapRule[] = [
  {
    id: 'shape-star',
    prompt: 'Chỉ chạm NGÔI SAO! ⭐',
    matches: (t) => t.shape === 'star',
  },
  {
    id: 'shape-circle',
    prompt: 'Chỉ chạm HÌNH TRÒN! ⚪',
    matches: (t) => t.shape === 'circle',
  },
  {
    id: 'color-blue',
    prompt: 'Chỉ chạm MÀU XANH DƯƠNG! 🔵',
    matches: (t) => t.colorKey === 'blue',
  },
  {
    id: 'color-red',
    prompt: 'Chỉ chạm MÀU ĐỎ! 🔴',
    matches: (t) => t.colorKey === 'red',
  },
  {
    id: 'num-even',
    prompt: 'Chỉ chạm SỐ CHẴN (2, 4, 6, 8)! 🔢',
    matches: (t) => t.number % 2 === 0,
  },
  {
    id: 'num-gt5',
    prompt: 'Chỉ chạm SỐ LỚN HƠN 5! 🔥',
    matches: (t) => t.number > 5,
  },
];

let tileSeq = 1;

export function generateRuleBoard(rule: TapRule): RuleTile[] {
  const board: RuleTile[] = [];
  for (let i = 0; i < 9; i++) {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const colorKey = COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)];
    const num = 1 + Math.floor(Math.random() * 9);
    board.push({
      id: tileSeq++,
      shape,
      colorKey,
      colorHex: TILE_COLORS[colorKey],
      number: num,
    });
  }

  // Guarantee at least 2 matching tiles so every board feels fair and responsive
  let matchCount = board.filter(rule.matches).length;
  for (let i = 0; i < board.length && matchCount < 2; i++) {
    if (!rule.matches(board[i])) {
      if (rule.id === 'shape-star') board[i].shape = 'star';
      else if (rule.id === 'shape-circle') board[i].shape = 'circle';
      else if (rule.id === 'color-blue') {
        board[i].colorKey = 'blue';
        board[i].colorHex = TILE_COLORS.blue;
      } else if (rule.id === 'color-red') {
        board[i].colorKey = 'red';
        board[i].colorHex = TILE_COLORS.red;
      } else if (rule.id === 'num-even') board[i].number = 2 * (1 + (i % 4));
      else if (rule.id === 'num-gt5') board[i].number = 6 + (i % 4);
      matchCount++;
    }
  }

  return board;
}

export function computeRuleTapStars(score: number): number {
  if (score >= 16) return 3;
  if (score >= 10) return 2;
  if (score >= 5) return 1;
  return 0;
}
