import { create } from 'zustand';

export type ElementType = 'water' | 'fire' | 'air' | 'earth' | 'ether';

export type GamePhase = 
  | 'intro' | 'player-info' 
  | 'exploring' | 'exploring_underwater' | 'exploring_madurai'
  | 'statue' | 'questions' | 'clue-reveal' | 'report' 
  | 'transition' | 'stone_rubbing';

export type TransitionType = 'diving' | 'rubbing_stones' | null;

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

  // Actions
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

  // AI Companion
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

  // AI conversation history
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

  startGame: () => set({ gamePhase: 'player-info' }),

  setPlayerInfo: (info) => set({ playerInfo: info }),

  enterForest: () => set({ gamePhase: 'exploring' }),

  findStatue: (element) => {
    const state = get();
    const expectedElement = state.statueOrder[state.currentStatueIndex];

    if (element === expectedElement) {
      set((state) => ({
        gamePhase: 'statue',
        statueProgress: {
          ...state.statueProgress,
          [element]: {
            ...state.statueProgress[element],
            found: true,
          },
        },
      }));
    }
  },

  answerQuestion: (questionId, value) => {
    const state = get();
    const currentElement = state.statueOrder[state.currentStatueIndex];

    set((state) => ({
      statueProgress: {
        ...state.statueProgress,
        [currentElement]: {
          ...state.statueProgress[currentElement],
          questionsAnswered: [
            ...state.statueProgress[currentElement].questionsAnswered,
            { questionId, value },
          ],
        },
      },
    }));
  },

  nextQuestion: () => {
    const state = get();

    if (state.currentQuestionIndex < 4) {
      set({
        currentQuestionIndex: state.currentQuestionIndex + 1,
      });
    }
  },

  completeStatue: () => {
    const state = get();
    const currentElement = state.statueOrder[state.currentStatueIndex];
    const isLastStatue = state.currentStatueIndex === 4;

    set((state) => ({
      statueProgress: {
        ...state.statueProgress,
        [currentElement]: {
          ...state.statueProgress[currentElement],
          completed: true,
        },
      },
      currentQuestionIndex: 0,
      gamePhase: isLastStatue ? 'report' : 'clue-reveal',
    }));
  },

  continueFromClue: () => {
    const state = get();

    set({
      currentStatueIndex: state.currentStatueIndex + 1,
      gamePhase: 'exploring',
      playerPosition: { x: 0, z: 0 },
    });
  },

  movePlayer: (x, z) =>
    set({
      playerPosition: { x, z },
    }),

  showStatueClue: (clue) =>
    set({
      showClue: true,
      clueText: clue,
    }),

  hideClue: () =>
    set({
      showClue: false,
      clueText: '',
    }),

  goToReport: () =>
    set({
      gamePhase: 'report',
    }),

  setAnimalsMigrating: (v) =>
    set({
      animalsMigrating: v,
    }),

  triggerTransition: (type) =>
    set({
      gamePhase: 'transition',
      transitionType: type,
    }),

  enterWorld: (phase) =>
    set({
      gamePhase: phase,
      playerPosition: { x: 0, z: 0 },
      transitionType: null,
    }),

  startStoneRubbing: () =>
    set({
      gamePhase: 'stone_rubbing',
    }),

  setNearStones: (v) =>
    set({
      nearStones: v,
    }),

  // Store AI conversation messages
  addChatMessage: (role, content) =>
    set((state) => ({
      chatHistory: [
        ...state.chatHistory,
        {
          role,
          content,
        },
      ],
    })),

  resetGame: () =>
    set({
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
    }),
}));