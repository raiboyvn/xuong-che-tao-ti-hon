export interface PixelPaletteColor {
  key: string;
  label: string;
  hex: string;
}

export interface PixelTemplate {
  id: string;
  title: string;
  emoji: string;
  /** 64 cells (8x8): hex color or '' for empty */
  cells: string[];
}

export const PIXEL_PALETTE: PixelPaletteColor[] = [
  { key: 'R', label: 'Đỏ', hex: '#EF4444' },
  { key: 'O', label: 'Cam', hex: '#F97316' },
  { key: 'Y', label: 'Vàng', hex: '#FACC15' },
  { key: 'G', label: 'Xanh lá', hex: '#22C55E' },
  { key: 'B', label: 'Xanh dương', hex: '#3B82F6' },
  { key: 'P', label: 'Tím', hex: '#A855F7' },
  { key: 'K', label: 'Hồng', hex: '#EC4899' },
  { key: 'D', label: 'Đen', hex: '#1E293B' },
];

const KEY_TO_HEX: Record<string, string> = Object.fromEntries(
  PIXEL_PALETTE.map((c) => [c.key, c.hex])
);

function parseRows(rows: string[]): string[] {
  const out: string[] = [];
  for (const row of rows) {
    for (const ch of row) {
      out.push(KEY_TO_HEX[ch] ?? '');
    }
  }
  return out;
}

export const PIXEL_TEMPLATES: PixelTemplate[] = [
  {
    id: 'heart',
    title: 'Trái Tim',
    emoji: '❤️',
    cells: parseRows([
      '........',
      '.RR..RR.',
      'RRRRRRRR',
      'RRRRRRRR',
      'RRRRRRRR',
      '.RRRRRR.',
      '..RRRR..',
      '...RR...',
    ]),
  },
  {
    id: 'rocket',
    title: 'Tên Lửa',
    emoji: '🚀',
    cells: parseRows([
      '...RR...',
      '..RRRR..',
      '..BBBB..',
      '..BYYB..',
      '.RBBBBR.',
      '.RR..RR.',
      '..O..O..',
      '..Y..Y..',
    ]),
  },
  {
    id: 'dino',
    title: 'Khủng Long',
    emoji: '🦕',
    cells: parseRows([
      '....GGG.',
      '...GGDG.',
      '...GGGG.',
      '..GGG...',
      '.GGGGG..',
      'GGGGGG..',
      '.G...G..',
      '.G...G..',
    ]),
  },
  {
    id: 'rainbow',
    title: 'Cầu Vồng',
    emoji: '🌈',
    cells: parseRows([
      '........',
      '..RRRR..',
      '.ROOOOR.',
      'ROYGGYOR',
      'ROYGGBOR',
      'RO.BB.OR',
      '........',
      '........',
    ]),
  },
];
