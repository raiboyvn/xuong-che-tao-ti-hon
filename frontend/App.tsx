import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LEVELS } from './src/data/levels';
import { PIPE_LEVELS } from './src/data/pipeLevels';
import {
  LevelDefinition,
  MascotHat,
  PipeLevelDefinition,
  PlayerProgress,
  ScreenName,
  WorkshopItem,
} from './src/types/game';
import {
  DEFAULT_PROGRESS,
  getTotalStars,
  loadProgress,
  resetProgress,
  saveProgress,
} from './src/utils/storage';
import { triggerHaptic } from './src/utils/haptics';
import { playSound, setBackgroundMusic } from './src/utils/sound';
import { HomeMapScreen } from './src/screens/HomeMapScreen';
import { WorkshopScreen } from './src/screens/WorkshopScreen';
import { PhysicsGameStage } from './src/components/PhysicsGameStage';
import { SpeedCatchStage } from './src/components/SpeedCatchStage';
import { PipeConnectStage } from './src/components/PipeConnectStage';
import { SimonMemoryStage } from './src/components/SimonMemoryStage';
import { BlockBlastStage } from './src/components/BlockBlastStage';
import { RunnerJumpStage } from './src/components/RunnerJumpStage';
import { WhackBotStage } from './src/components/WhackBotStage';
import { MemoryMatchStage } from './src/components/MemoryMatchStage';
import { ParentalGateModal } from './src/components/ParentalGateModal';

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(LEVELS[0]);
  const [activePipeLevel, setActivePipeLevel] = useState<PipeLevelDefinition>(PIPE_LEVELS[0]);
  const [progress, setProgress] = useState<PlayerProgress>(DEFAULT_PROGRESS);
  const [parentModalVisible, setParentModalVisible] = useState(false);

  useEffect(() => {
    void loadProgress().then(setProgress);
  }, []);

  // Play gentle looping BGM whenever sound is enabled (auto-pause in Simon Memory)
  useEffect(() => {
    const shouldPlayBgm = progress.soundEnabled && screen !== 'simon';
    setBackgroundMusic(shouldPlayBgm);
    return () => setBackgroundMusic(false);
  }, [progress.soundEnabled, screen]);

  const persist = (next: PlayerProgress) => {
    setProgress(next);
    void saveProgress(next);
  };

  const handleCompleteLevel = (starsEarned: number) => {
    const prev = progress.starsByLevel[activeLevel.id] ?? 0;
    persist({
      ...progress,
      starsByLevel: {
        ...progress.starsByLevel,
        [activeLevel.id]: Math.max(prev, starsEarned),
      },
    });
  };

  const handleCompletePipeLevel = (starsEarned: number) => {
    const prev = progress.pipeStarsByLevel?.[activePipeLevel.id] ?? 0;
    persist({
      ...progress,
      pipeStarsByLevel: {
        ...(progress.pipeStarsByLevel ?? {}),
        [activePipeLevel.id]: Math.max(prev, starsEarned),
      },
    });
  };

  const handleSimonProgress = (roundCleared: number, starsEarned: number) => {
    persist({
      ...progress,
      simonBestRound: Math.max(progress.simonBestRound ?? 0, roundCleared),
      simonStars: Math.max(progress.simonStars ?? 0, starsEarned),
    });
  };

  const handleBlocksUpdate = (score: number, starsEarned: number) => {
    persist({
      ...progress,
      blocksBestScore: Math.max(progress.blocksBestScore ?? 0, score),
      blocksStars: Math.max(progress.blocksStars ?? 0, starsEarned),
    });
  };

  const handleRunnerComplete = (score: number, starsEarned: number) => {
    persist({
      ...progress,
      runnerBestScore: Math.max(progress.runnerBestScore ?? 0, score),
      runnerStars: Math.max(progress.runnerStars ?? 0, starsEarned),
    });
  };

  const handleWhackComplete = (score: number, starsEarned: number) => {
    persist({
      ...progress,
      whackBestScore: Math.max(progress.whackBestScore ?? 0, score),
      whackStars: Math.max(progress.whackStars ?? 0, starsEarned),
    });
  };

  const handleMemoryComplete = (moves: number, starsEarned: number) => {
    const prevBest = progress.memoryBestMoves ?? 0;
    persist({
      ...progress,
      memoryBestMoves: prevBest === 0 ? moves : Math.min(prevBest, moves),
      memoryStars: Math.max(progress.memoryStars ?? 0, starsEarned),
    });
  };

  const handleWorkshopSelect = (item: WorkshopItem) => {
    const totalStars = getTotalStars(progress);
    const alreadyUnlocked = progress.unlockedItems.includes(item.id);
    if (!alreadyUnlocked && totalStars < item.cost) {
      triggerHaptic(progress.hapticsEnabled, 'warning');
      playSound(progress.soundEnabled, 'retry');
      return;
    }

    const nextUnlocked = alreadyUnlocked
      ? progress.unlockedItems
      : [...progress.unlockedItems, item.id];

    const nextMascot =
      item.type === 'color'
        ? { ...progress.mascot, color: item.value }
        : { ...progress.mascot, hat: item.value as MascotHat };

    triggerHaptic(progress.hapticsEnabled, 'success');
    playSound(progress.soundEnabled, alreadyUnlocked ? 'tap' : 'unlock');
    persist({
      ...progress,
      unlockedItems: nextUnlocked,
      mascot: nextMascot,
    });
  };

  const nextPipeLevel = PIPE_LEVELS.find((l) => l.id === activePipeLevel.id + 1);
  const goHome = () => {
    playSound(progress.soundEnabled, 'tap');
    setScreen('home');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.phoneFrame}>
        {screen === 'home' && (
          <HomeMapScreen
            progress={progress}
            onSelectLevel={(lvl) => {
              playSound(progress.soundEnabled, 'tap');
              setActiveLevel(lvl);
              setScreen('play');
            }}
            onSelectPipeLevel={(pl) => {
              playSound(progress.soundEnabled, 'tap');
              setActivePipeLevel(pl);
              setScreen('pipe');
            }}
            onOpenSimon={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('simon');
            }}
            onOpenBlocks={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('blocks');
            }}
            onOpenRunner={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('runner');
            }}
            onOpenWhack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('whack');
            }}
            onOpenMemory={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('memory');
            }}
            onOpenWorkshop={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('workshop');
            }}
            onOpenParents={() => {
              playSound(progress.soundEnabled, 'tap');
              setParentModalVisible(true);
            }}
            onToggleSound={() => {
              const nextVal = !progress.soundEnabled;
              persist({ ...progress, soundEnabled: nextVal });
              if (nextVal) playSound(true, 'tap');
            }}
          />
        )}

        {screen === 'workshop' && (
          <WorkshopScreen
            progress={progress}
            onSelectOrUnlock={handleWorkshopSelect}
            onBack={goHome}
          />
        )}

        {screen === 'play' &&
          (activeLevel.mode === 'speed-catch' ? (
            <SpeedCatchStage
              level={activeLevel}
              mascotStyle={progress.mascot}
              hapticsEnabled={progress.hapticsEnabled}
              soundEnabled={progress.soundEnabled}
              onComplete={handleCompleteLevel}
              onBack={goHome}
            />
          ) : (
            <PhysicsGameStage
              level={activeLevel}
              mascotStyle={progress.mascot}
              hapticsEnabled={progress.hapticsEnabled}
              soundEnabled={progress.soundEnabled}
              onComplete={handleCompleteLevel}
              onBack={goHome}
            />
          ))}

        {screen === 'pipe' && (
          <PipeConnectStage
            level={activePipeLevel}
            mascotStyle={progress.mascot}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onComplete={handleCompletePipeLevel}
            onNextLevel={
              nextPipeLevel
                ? () => {
                    playSound(progress.soundEnabled, 'tap');
                    setActivePipeLevel(nextPipeLevel);
                  }
                : undefined
            }
            onBack={goHome}
          />
        )}

        {screen === 'simon' && (
          <SimonMemoryStage
            mascotStyle={progress.mascot}
            bestRound={progress.simonBestRound ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onProgress={handleSimonProgress}
            onBack={goHome}
          />
        )}

        {screen === 'blocks' && (
          <BlockBlastStage
            mascotStyle={progress.mascot}
            bestScore={progress.blocksBestScore ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onScoreUpdate={handleBlocksUpdate}
            onBack={goHome}
          />
        )}

        {screen === 'runner' && (
          <RunnerJumpStage
            mascotStyle={progress.mascot}
            bestScore={progress.runnerBestScore ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onComplete={handleRunnerComplete}
            onBack={goHome}
          />
        )}

        {screen === 'whack' && (
          <WhackBotStage
            mascotStyle={progress.mascot}
            bestScore={progress.whackBestScore ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onComplete={handleWhackComplete}
            onBack={goHome}
          />
        )}

        {screen === 'memory' && (
          <MemoryMatchStage
            mascotStyle={progress.mascot}
            bestMoves={progress.memoryBestMoves ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onComplete={handleMemoryComplete}
            onBack={goHome}
          />
        )}
      </View>

      <ParentalGateModal
        visible={parentModalVisible}
        hapticsEnabled={progress.hapticsEnabled}
        soundEnabled={progress.soundEnabled}
        onToggleHaptics={(val) => persist({ ...progress, hapticsEnabled: val })}
        onToggleSound={(val) => persist({ ...progress, soundEnabled: val })}
        onResetProgress={() => {
          void resetProgress().then(setProgress);
        }}
        onClose={() => setParentModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F3E8D2',
    alignItems: 'center',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFF8E7',
  },
});
