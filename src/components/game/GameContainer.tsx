import { ForestScene } from './ForestScene';
import { UnderwaterScene } from './UnderwaterScene';
import { BurningCityScene } from './BurningCityScene';
import { SparkFollowScene } from './SparkFollowScene';
import { AirWorldScene } from './AirWorldScene';
import { EarthWorldScene } from './EarthWorldScene';
import { EtherWorldScene } from './EtherWorldScene';
import { IntroScreen } from './IntroScreen';
import { PlayerInfoForm } from './PlayerInfoForm';
import { StatueEncounter } from './StatueEncounter';
import { QuestionPanel } from './QuestionPanel';
import { PersonalityReport } from './PersonalityReport';
import { GameHUD } from './GameHUD';
import { MiniMap } from './MiniMap';
import { ClueReveal } from './ClueReveal';
import { TransitionOverlay } from './TransitionOverlay';
import { StoneRubbingInteraction } from './StoneRubbingInteraction';
import { ThirukkuralOverlay } from './ThirukkuralOverlay';
import PsyQuestChatbot from './PsyQuestChatbot';
import { useGameStore } from '@/store/gameStore';

export function GameContainer() {
  const { gamePhase, statueOrder, currentStatueIndex } = useGameStore();

  const currentElement = statueOrder[currentStatueIndex];

  // --- Which 3D canvas scene to show ---

  // Forest hub: central discovery world between all elements
  const showForest = gamePhase === 'exploring';

  // Water world (Kumari Kandam)
  const showUnderwaterWorld =
    gamePhase === 'exploring_underwater' ||
    ((gamePhase === 'statue' || gamePhase === 'questions' || gamePhase === 'clue-reveal') && currentElement === 'water');

  // Fire world (Burning City / Madurai)
  const showMaduraiWorld =
    gamePhase === 'exploring_madurai' ||
    ((gamePhase === 'statue' || gamePhase === 'questions' || gamePhase === 'clue-reveal') && currentElement === 'fire');

  // Air, Earth, Ether worlds self-manage visibility based on gamePhase and element

  const isIn3DWorld =
    gamePhase !== 'intro' &&
    gamePhase !== 'player-info' &&
    gamePhase !== 'report' &&
    gamePhase !== 'transition' &&
    gamePhase !== 'stone_rubbing';

  const audioLabel =
    gamePhase === 'exploring_underwater'
      ? 'Underwater Ambience'
      : gamePhase === 'exploring_madurai'
      ? 'Burning City'
      : gamePhase === 'exploring_air'
      ? 'Wind Ambience'
      : gamePhase === 'exploring_earth'
      ? 'Ancient Earth'
      : gamePhase === 'exploring_ether'
      ? 'Cosmic Silence'
      : gamePhase === 'spark_follow'
      ? 'Fire Trail'
      : 'Forest Ambience';

  const showAudioIndicator =
    gamePhase === 'exploring' ||
    gamePhase === 'exploring_underwater' ||
    gamePhase === 'exploring_madurai' ||
    gamePhase === 'exploring_air' ||
    gamePhase === 'exploring_earth' ||
    gamePhase === 'exploring_ether' ||
    gamePhase === 'spark_follow';

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      {/* === 3D Canvas Scenes === */}

      {/* Forest Hub (central discovery between all elements) */}
      {showForest && <ForestScene />}

      {/* Underwater (water elemental world) */}
      {showUnderwaterWorld && <UnderwaterScene />}

      {/* Spark follow (fire discovery corridor) */}
      <SparkFollowScene />

      {/* Burning City / Madurai (fire elemental world) */}
      {showMaduraiWorld && <BurningCityScene />}

      {/* Air, Earth, Ether worlds (self-managing visibility) */}
      <AirWorldScene />
      <EarthWorldScene />
      <EtherWorldScene />

      {/* === UI Overlays === */}
      <IntroScreen />
      <PlayerInfoForm />
      <GameHUD />
      <MiniMap />
      <StatueEncounter />
      <QuestionPanel />
      <ClueReveal />
      <PersonalityReport />

      {/* === Transitions & Interactions === */}
      <TransitionOverlay />
      <StoneRubbingInteraction />
      <ThirukkuralOverlay />

      {/* AI Chatbot (Single unified gameplay companion) */}
      {isIn3DWorld && <PsyQuestChatbot />}

      {/* Audio indicator */}
      {showAudioIndicator && (
        <div className="fixed bottom-4 right-20 z-30">
          <div className="glass-panel px-3 py-2 rounded-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-muted-foreground font-body">
              {audioLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
