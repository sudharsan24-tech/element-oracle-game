import { create } from 'zustand';

export type ElementType = 'water' | 'fire' | 'air' | 'earth' | 'ether';

export type GamePhase =
  | 'intro' | 'player-info'
  | 'exploring' | 'exploring_underwater' | 'exploring_madurai'
  | 'exploring_air' | 'exploring_earth' | 'exploring_ether'
  | 'statue' | 'questions' | 'clue-reveal' | 'report'
  | 'transition' | 'stone_rubbing'
  | 'spark_follow';

export type TransitionType = 'diving' | 'rubbing_stones' | 'fire_gate' | 'wind_lift' | 'earth_descent' | 'ether_ascend' | null;

export type ElementJourneyPhase =
  | 'intro'
  | 'discovery'
  | 'following'
  | 'destination'
  | 'realm'
  | 'completed';

export interface Answer {
  questionId: string;
  value: number;
}

export interface StatueProgress {
  found: boolean;
  questionsAnswered: Answer[];
  completed: boolean;
}

export interface PlayerInfo {
  name: string;
  age: number;
  institution: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface GameState {
  chatHistory: ChatMessage[];
  gamePhase: GamePhase;
  currentStatueIndex: number;
  statueOrder: ElementType[];
  statueProgress: Record<ElementType, StatueProgress>;
  currentQuestionIndex: number;
  playerPosition: { x: number; z: number };
  showClue: boolean;
  clueText: string;
  playerInfo: PlayerInfo | null;
  animalsMigrating: boolean;
  explorationTimer: number;
  transitionType: TransitionType;
  nearStones: boolean;
  elementalJourneyPhase: ElementJourneyPhase;
  waterBodyReached: boolean;
  sparkActive: boolean;
  sparkPosition: { x: number; z: number };
  windTrailActive: boolean;
  etherPuzzleSolved: boolean;
  earthCluesTouched: number;
  startGame: () => void;
  setPlayerInfo: (info: PlayerInfo) => void;
  enterForest: () => void;
  findStatue: (element: ElementType) => void;
  answerQuestion: (questionId: string, value: number) => void;
  nextQuestion: () => void;
  completeStatue: () => void;
  continueFromClue: () => void;
  movePlayer: (x: number, z: number) => void;
  showStatueClue: (clue: string) => void;
  hideClue: () => void;
  goToReport: () => void;
  resetGame: () => void;
  setAnimalsMigrating: (v: boolean) => void;
  triggerTransition: (type: TransitionType) => void;
  enterWorld: (phase: GamePhase) => void;
  startStoneRubbing: () => void;
  setNearStones: (v: boolean) => void;
  setElementalJourneyPhase: (phase: ElementJourneyPhase) => void;
  setWaterBodyReached: (v: boolean) => void;
  setSparkActive: (v: boolean) => void;
  setSparkPosition: (x: number, z: number) => void;
  setWindTrailActive: (v: boolean) => void;
  setEtherPuzzleSolved: (v: boolean) => void;
  incrementEarthClues: () => void;
  addChatMessage: (role: ChatMessage['role'], content: string) => void;
}

const initialStatueProgress: Record<ElementType, StatueProgress> = {
  water: { found: false, questionsAnswered: [], completed: false },
  fire: { found: false, questionsAnswered: [], completed: false },
  air: { found: false, questionsAnswered: [], completed: false },
  earth: { found: false, questionsAnswered: [], completed: false },
  ether: { found: false, questionsAnswered: [], completed: false },
};

export const useGameStore = create<GameState>((set, get) => ({
  gamePhase: 'intro',
  chatHistory: [],
  currentStatueIndex: 0,
  statueOrder: ['water', 'fire', 'air', 'earth', 'ether'],
  statueProgress: { ...initialStatueProgress },
  currentQuestionIndex: 0,
  playerPosition: { x: 0, z: 0 },
  showClue: false,
  clueText: '',
  playerInfo: null,
  animalsMigrating: false,
  explorationTimer: 0,
  transitionType: null,
  nearStones: false,
  elementalJourneyPhase: 'intro',
  waterBodyReached: false,
  sparkActive: false,
  sparkPosition: { x: 0, z: 18 },
  windTrailActive: false,
  etherPuzzleSolved: false,
  earthCluesTouched: 0,
  thirukkuralStatuesActivated: [false, false, false],
  activeThirukkuralIndex: null,
  earthShrineRestored: false,
  airBridgeDiscovered: false,

  startGame: () => set({ gamePhase: 'player-info' }),
  setPlayerInfo: (info) => set({ playerInfo: info }),
  enterForest: () => set({ gamePhase: 'exploring', elementalJourneyPhase: 'intro' }),

  findStatue: (element) => {
    const state = get();
    const expectedElement = state.statueOrder[state.currentStatueIndex];
    if (element === expectedElement) {
      set((s) => ({
        gamePhase: 'statue',
        statueProgress: {
          ...s.statueProgress,
          [element]: { ...s.statueProgress[element], found: true },
        },
      }));
    }
  },

  answerQuestion: (questionId, value) => {
    const state = get();
    const currentElement = state.statueOrder[state.currentStatueIndex];
    set((s) => ({
      statueProgress: {
        ...s.statueProgress,
        [currentElement]: {
          ...s.statueProgress[currentElement],
          questionsAnswered: [
            ...s.statueProgress[currentElement].questionsAnswered,
            { questionId, value },
          ],
        },
      },
    }));
  },

  nextQuestion: () => {
    const state = get();
    if (state.currentQuestionIndex < 4) {
      set({ currentQuestionIndex: state.currentQuestionIndex + 1 });
    }
  },

  completeStatue: () => {
    const state = get();
    const currentElement = state.statueOrder[state.currentStatueIndex];
    const isLastStatue = state.currentStatueIndex === 4;
    set((s) => ({
      statueProgress: {
        ...s.statueProgress,
        [currentElement]: { ...s.statueProgress[currentElement], completed: true },
      },
      currentQuestionIndex: 0,
      gamePhase: isLastStatue ? 'report' : 'clue-reveal',
    }));
  },

  continueFromClue: () => {
    const state = get();
    const nextIndex = state.currentStatueIndex + 1;
    // CRITICAL: Always return player to Forest Hub between elements!
    set({
      currentStatueIndex: nextIndex,
      gamePhase: 'exploring',
      transitionType: null,
      playerPosition: { x: 0, z: 4 },
      elementalJourneyPhase: 'intro',
      waterBodyReached: false,
      sparkActive: false,
      windTrailActive: false,
      etherPuzzleSolved: false,
      earthCluesTouched: 0,
      nearStones: false,
      activeThirukkuralIndex: null,
      airBridgeDiscovered: false,
      earthShrineRestored: false,
    });
  },

  movePlayer: (x, z) => set({ playerPosition: { x, z } }),
  showStatueClue: (clue) => set({ showClue: true, clueText: clue }),
  hideClue: () => set({ showClue: false, clueText: '' }),
  goToReport: () => set({ gamePhase: 'report' }),
  setAnimalsMigrating: (v) => set({ animalsMigrating: v }),
  triggerTransition: (type) => set({ gamePhase: 'transition', transitionType: type }),
  enterWorld: (phase) => {
    const startZ = phase === 'exploring_madurai' ? 24 : 0;
    set({
      gamePhase: phase,
      playerPosition: { x: 0, z: startZ },
      transitionType: null,
      elementalJourneyPhase: 'realm',
    });
  },
  startStoneRubbing: () => set({ gamePhase: 'stone_rubbing' }),
  setNearStones: (v) => set({ nearStones: v }),
  setElementalJourneyPhase: (phase) => set({ elementalJourneyPhase: phase }),
  setWaterBodyReached: (v) => set({ waterBodyReached: v }),
  setSparkActive: (v) => set({ sparkActive: v }),
  setSparkPosition: (x, z) => set({ sparkPosition: { x, z } }),
  setWindTrailActive: (v) => set({ windTrailActive: v }),
  setEtherPuzzleSolved: (v) => set({ etherPuzzleSolved: v }),
  incrementEarthClues: () => set((s) => ({ earthCluesTouched: s.earthCluesTouched + 1 })),
  activateThirukkuralStatue: (index) => {
    const current = get().thirukkuralStatuesActivated;
    const next: [boolean, boolean, boolean] = [...current];
    next[index] = true;
    set({ thirukkuralStatuesActivated: next, activeThirukkuralIndex: index });
  },
  setActiveThirukkural: (index) => set({ activeThirukkuralIndex: index }),
  restoreEarthShrine: () => set({ earthShrineRestored: true }),
  setAirBridgeDiscovered: (v) => set({ airBridgeDiscovered: v }),
  addChatMessage: (role, content) => set((s) => ({ chatHistory: [...s.chatHistory, { role, content }] })),

  resetGame: () => set({
    gamePhase: 'intro',
    chatHistory: [],
    currentStatueIndex: 0,
    statueProgress: { ...initialStatueProgress },
    currentQuestionIndex: 0,
    playerPosition: { x: 0, z: 0 },
    showClue: false,
    clueText: '',
    playerInfo: null,
    animalsMigrating: false,
    explorationTimer: 0,
    transitionType: null,
    nearStones: false,
    elementalJourneyPhase: 'intro',
    waterBodyReached: false,
    sparkActive: false,
    sparkPosition: { x: 0, z: 18 },
    windTrailActive: false,
    etherPuzzleSolved: false,
    earthCluesTouched: 0,
    thirukkuralStatuesActivated: [false, false, false],
    activeThirukkuralIndex: null,
    earthShrineRestored: false,
    airBridgeDiscovered: false,
  }),
}));
