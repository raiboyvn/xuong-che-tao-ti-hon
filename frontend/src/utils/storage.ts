import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlayerProgress } from '../types/game';

const STORAGE_KEY = 'xuong_che_tao_ti_hon_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  starsByLevel: {},
  pipeStarsByLevel: {},
  simonStars: 0,
  simonBestRound: 0,
  blocksStars: 0,
  blocksBestScore: 0,
  runnerStars: 0,
  runnerBestScore: 0,
  whackStars: 0,
  whackBestScore: 0,
  memoryStars: 0,
  memoryBestMoves: 0,
  unlockedItems: ['color-sky', 'hat-none'],
  mascot: {
    color: '#4D96FF',
    hat: 'none',
  },
  hapticsEnabled: true,
  soundEnabled: true,
};

export function getTotalStars(progress: PlayerProgress): number {
  const physicsStars = Object.values(progress.starsByLevel).reduce((sum, s) => sum + s, 0);
  const pipeStars = Object.values(progress.pipeStarsByLevel ?? {}).reduce((sum, s) => sum + s, 0);
  return (
    physicsStars +
    pipeStars +
    (progress.simonStars ?? 0) +
    (progress.blocksStars ?? 0) +
    (progress.runnerStars ?? 0) +
    (progress.whackStars ?? 0) +
    (progress.memoryStars ?? 0)
  );
}

export async function loadProgress(): Promise<PlayerProgress> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      mascot: {
        ...DEFAULT_PROGRESS.mascot,
        ...(parsed.mascot ?? {}),
      },
      unlockedItems: Array.isArray(parsed.unlockedItems)
        ? Array.from(new Set([...DEFAULT_PROGRESS.unlockedItems, ...parsed.unlockedItems]))
        : DEFAULT_PROGRESS.unlockedItems,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export async function saveProgress(progress: PlayerProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write errors gracefully
  }
}

export async function resetProgress(): Promise<PlayerProgress> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage clear errors
  }
  return DEFAULT_PROGRESS;
}
