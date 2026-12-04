export type GameMode = 'draw' | 'reflex-puzzle' | 'speed-catch';

export type MascotHat = 'none' | 'antenna' | 'propeller' | 'crown' | 'wizard';

export type MascotExpression = 'happy' | 'curious' | 'celebrate' | 'encourage';

export interface MascotStyle {
  color: string;
  hat: MascotHat;
}

export interface Point {
  x: number;
  y: number;
}

export interface PlatformSpec {
  id: string;
  x: number; // center x in virtual 360x520 space
  y: number; // center y
  width: number;
  height: number;
  angle?: number; // radians
  color?: string;
  kind?: 'solid' | 'hazard' | 'bounce' | 'gate';
}

export interface StarSpec {
  id: string;
  x: number;
  y: number;
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  mode: GameMode;
  worldName: string;
  accentColor: string;
  // Physics stage specs (for 'draw' and 'reflex-puzzle')
  start?: Point;
  goal?: Point;
  platforms?: PlatformSpec[];
  stars?: StarSpec[];
  hintPath?: Point[];
  maxInk?: number;
  // Speed-catch specs
  durationSec?: number;
  targetScore?: number;
}

export interface WorkshopItem {
  id: string;
  type: 'color' | 'hat';
  label: string;
  value: string;
  cost: number;
  emoji: string;
}

export interface PlayerProgress {
  starsByLevel: Record<number, number>;
  pipeStarsByLevel: Record<number, number>;
  simonStars: number;
  simonBestRound: number;
  blocksStars: number;
  blocksBestScore: number;
  runnerStars: number;
  runnerBestScore: number;
  whackStars: number;
  whackBestScore: number;
  memoryStars: number;
  memoryBestMoves: number;
  unlockedItems: string[];
  mascot: MascotStyle;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

export type ScreenName =
  | 'home'
  | 'play'
  | 'workshop'
  | 'pipe'
  | 'simon'
  | 'blocks'
  | 'runner'
  | 'whack'
  | 'memory';

export interface PipePairSpec {
  id: string;
  color: string;
  label: string;
  start: [number, number]; // [row, col]
  end: [number, number];   // [row, col]
}

export interface PipeLevelDefinition {
  id: number;
  title: string;
  gridSize: number;
  pairs: PipePairSpec[];
}
