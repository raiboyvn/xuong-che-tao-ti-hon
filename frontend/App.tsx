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
  SavedPixelArt,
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
import { RuleTapStage } from './src/components/RuleTapStage';
import { PixelArtStage } from './src/components/PixelArtStage';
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
    const best = Math.max(prev, starsEarned);
    persist({
      ...progress,
      starsByLevel: {
        ...progress.starsByLevel,
        [activeLevel.id]: best,
      },
    });
  };

  const handleCompletePipeLevel = (starsEarned: number) => {
    const prev = progress.pipeStarsByLevel?.[activePipeLevel.id] ?? 0;
    const best = Math.max(prev, starsEarned);
    persist({
      ...progress,
      pipeStarsByLevel: {
        ...(progress.pipeStarsByLevel ?? {}),
        [activePipeLevel.id]: best,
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

  const handleRuleTapComplete = (score: number, starsEarned: number) => {
    persist({
      ...progress,
      ruleTapBestScore: Math.max(progress.ruleTapBestScore ?? 0, score),
      ruleTapStars: Math.max(progress.ruleTapStars ?? 0, starsEarned),
    });
  };

  const handleSavePixelArt = (art: SavedPixelArt, earnedStar: boolean) => {
    const prevArts = progress.savedPixelArts ?? [];
    const nextStars = earnedStar ? Math.min(3, (progress.pixelStars ?? 0) + 1) : (progress.pixelStars ?? 0);
    persist({
      ...progress,
      pixelStars: nextStars,
      savedPixelArts: [...prevArts.slice(-9), art],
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
            onOpenRuleTap={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('ruletap');
            }}
            onOpenPixel={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('pixel');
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
            onBack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('home');
            }}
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
              onBack={() => {
                playSound(progress.soundEnabled, 'tap');
                setScreen('home');
              }}
            />
          ) : (
            <PhysicsGameStage
              level={activeLevel}
              mascotStyle={progress.mascot}
              hapticsEnabled={progress.hapticsEnabled}
              soundEnabled={progress.soundEnabled}
              onComplete={handleCompleteLevel}
              onBack={() => {
                playSound(progress.soundEnabled, 'tap');
                setScreen('home');
              }}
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
            onBack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('home');
            }}
          />
        )}

        {screen === 'simon' && (
          <SimonMemoryStage
            mascotStyle={progress.mascot}
            bestRound={progress.simonBestRound ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onProgress={handleSimonProgress}
            onBack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('home');
            }}
          />
        )}

        {screen === 'ruletap' && (
          <RuleTapStage
            mascotStyle={progress.mascot}
            bestScore={progress.ruleTapBestScore ?? 0}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onComplete={handleRuleTapComplete}
            onBack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('home');
            }}
          />
        )}

        {screen === 'pixel' && (
          <PixelArtStage
            mascotStyle={progress.mascot}
            savedArts={progress.savedPixelArts ?? []}
            hapticsEnabled={progress.hapticsEnabled}
            soundEnabled={progress.soundEnabled}
            onSaveArt={handleSavePixelArt}
            onBack={() => {
              playSound(progress.soundEnabled, 'tap');
              setScreen('home');
            }}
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
