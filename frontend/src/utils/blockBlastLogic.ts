export const BOARD_SIZE = 8;

export interface BlockShape {
  id: string;
  color: string;
  cells: [number, number][]; // relative [row, col]
}

export const BLOCK_CATALOG: Omit<BlockShape, 'id'>[] = [
  { color: '#EF4444', cells: [[0, 0]] },
  { color: '#3B82F6', cells: [[0, 0], [0, 1]] },
  { color: '#22C55E', cells: [[0, 0], [1, 0]] },
  { color: '#F59E0B', cells: [[0, 0], [0, 1], [0, 2]] },
  { color: '#A855F7', cells: [[0, 0], [1, 0], [2, 0]] },
  { color: '#EC4899', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { color: '#06B6D4', cells: [[0, 0], [1, 0], [1, 1]] },
  { color: '#F97316', cells: [[0, 1], [1, 0], [1, 1]] },
  { color: '#10B981', cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { color: '#6366F1', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
];

let pieceSeq = 1;

export function createEmptyBoard(): (string | null)[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function drawRandomTray(count = 3): BlockShape[] {
  const out: BlockShape[] = [];
  for (let i = 0; i < count; i++) {
    const pick = BLOCK_CATALOG[Math.floor(Math.random() * BLOCK_CATALOG.length)];
    out.push({
      id: `blk-${pieceSeq++}`,
      color: pick.color,
      cells: pick.cells,
    });
  }
  return out;
}

export function canPlaceShape(
  board: (string | null)[][],
  shape: BlockShape,
  baseRow: number,
  baseCol: number
): boolean {
  for (const [dr, dc] of shape.cells) {
    const r = baseRow + dr;
    const c = baseCol + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function placeAndClear(
  board: (string | null)[][],
  shape: BlockShape,
  baseRow: number,
  baseCol: number
): { nextBoard: (string | null)[][]; linesCleared: number; pointsGained: number } {
  const nextBoard = board.map((row) => [...row]);
  for (const [dr, dc] of shape.cells) {
    nextBoard[baseRow + dr][baseCol + dc] = shape.color;
  }

  const fullRows: number[] = [];
  const fullCols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) fullRows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let allFilled = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (nextBoard[r][c] === null) {
        allFilled = false;
        break;
      }
    }
    if (allFilled) fullCols.push(c);
  }

  for (const r of fullRows) {
    for (let c = 0; c < BOARD_SIZE; c++) nextBoard[r][c] = null;
  }
  for (const c of fullCols) {
    for (let r = 0; r < BOARD_SIZE; r++) nextBoard[r][c] = null;
  }

  const linesCleared = fullRows.length + fullCols.length;
  const lineBonus = linesCleared > 0 ? linesCleared * 10 * linesCleared : 0;
  const pointsGained = shape.cells.length + lineBonus;

  return { nextBoard, linesCleared, pointsGained };
}

export function hasAnyValidMove(board: (string | null)[][], tray: (BlockShape | null)[]): boolean {
  for (const shape of tray) {
    if (!shape) continue;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlaceShape(board, shape, r, c)) return true;
      }
    }
  }
  return false;
}

export function computeBlockStars(score: number): number {
  if (score >= 120) return 3;
  if (score >= 60) return 2;
  if (score >= 25) return 1;
  return 0;
}
