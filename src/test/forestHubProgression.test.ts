import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '@/store/gameStore';
import { VERIFIED_THIRUKKURALS } from '@/data/thirukkural';

describe('Forest Hub & Progression Architecture', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  it('starts game in player-info and transitions to Forest Hub at index 0 (Water)', () => {
    const store = useGameStore.getState();
    expect(store.gamePhase).toBe('intro');

    store.startGame();
    expect(useGameStore.getState().gamePhase).toBe('player-info');

    store.setPlayerInfo({ name: 'Traveler', age: 24, institution: 'Tamil Heritage' });
    store.enterForest();

    const state = useGameStore.getState();
    expect(state.gamePhase).toBe('exploring');
    expect(state.currentStatueIndex).toBe(0);
    expect(state.statueOrder[0]).toBe('water');
  });

  it('returns player to Forest Hub after completing Water trial', () => {
    useGameStore.getState().enterForest();

    // Player enters underwater world
    useGameStore.getState().enterWorld('exploring_underwater');
    expect(useGameStore.getState().gamePhase).toBe('exploring_underwater');

    // Water statue found and questions answered
    useGameStore.getState().findStatue('water');
    expect(useGameStore.getState().gamePhase).toBe('statue');

    useGameStore.setState({ gamePhase: 'questions' });
    for (let i = 0; i < 5; i++) {
      useGameStore.getState().answerQuestion(`water_${i + 1}`, 5);
      if (i < 4) useGameStore.getState().nextQuestion();
    }
    useGameStore.getState().completeStatue();
    expect(useGameStore.getState().gamePhase).toBe('clue-reveal');

    // Player continues from clue -> MUST RETURN TO FOREST HUB!
    useGameStore.getState().continueFromClue();
    const state = useGameStore.getState();
    expect(state.gamePhase).toBe('exploring');
    expect(state.currentStatueIndex).toBe(1);
    expect(state.statueOrder[state.currentStatueIndex]).toBe('fire');
    expect(state.playerPosition).toEqual({ x: 0, z: 4 });
  });

  it('returns player to Forest Hub after completing Fire trial', () => {
    // Set to Fire phase
    useGameStore.setState({
      gamePhase: 'exploring',
      currentStatueIndex: 1,
    });

    // Enter Madurai
    useGameStore.getState().enterWorld('exploring_madurai');
    useGameStore.getState().findStatue('fire');
    useGameStore.setState({ gamePhase: 'questions' });

    for (let i = 0; i < 5; i++) {
      useGameStore.getState().answerQuestion(`fire_${i + 1}`, 4);
      if (i < 4) useGameStore.getState().nextQuestion();
    }
    useGameStore.getState().completeStatue();
    expect(useGameStore.getState().gamePhase).toBe('clue-reveal');

    // Continue -> MUST RETURN TO FOREST HUB for Air discovery!
    useGameStore.getState().continueFromClue();
    const state = useGameStore.getState();
    expect(state.gamePhase).toBe('exploring');
    expect(state.currentStatueIndex).toBe(2);
    expect(state.statueOrder[state.currentStatueIndex]).toBe('air');
    expect(state.playerPosition).toEqual({ x: 0, z: 4 });
  });

  it('returns player to Forest Hub after completing Air trial', () => {
    useGameStore.setState({
      gamePhase: 'exploring',
      currentStatueIndex: 2,
    });

    useGameStore.getState().enterWorld('exploring_air');
    useGameStore.getState().findStatue('air');
    useGameStore.setState({ gamePhase: 'questions' });

    for (let i = 0; i < 5; i++) {
      useGameStore.getState().answerQuestion(`air_${i + 1}`, 4);
      if (i < 4) useGameStore.getState().nextQuestion();
    }
    useGameStore.getState().completeStatue();
    expect(useGameStore.getState().gamePhase).toBe('clue-reveal');

    // Continue -> MUST RETURN TO FOREST HUB for Earth discovery!
    useGameStore.getState().continueFromClue();
    const state = useGameStore.getState();
    expect(state.gamePhase).toBe('exploring');
    expect(state.currentStatueIndex).toBe(3);
    expect(state.statueOrder[state.currentStatueIndex]).toBe('earth');
    expect(state.playerPosition).toEqual({ x: 0, z: 4 });
  });

  it('returns player to Forest Hub after completing Earth trial', () => {
    useGameStore.setState({
      gamePhase: 'exploring',
      currentStatueIndex: 3,
    });

    useGameStore.getState().enterWorld('exploring_earth');
    useGameStore.getState().findStatue('earth');
    useGameStore.setState({ gamePhase: 'questions' });

    for (let i = 0; i < 5; i++) {
      useGameStore.getState().answerQuestion(`earth_${i + 1}`, 3);
      if (i < 4) useGameStore.getState().nextQuestion();
    }
    useGameStore.getState().completeStatue();
    expect(useGameStore.getState().gamePhase).toBe('clue-reveal');

    // Continue -> MUST RETURN TO FOREST HUB for Ether discovery!
    useGameStore.getState().continueFromClue();
    const state = useGameStore.getState();
    expect(state.gamePhase).toBe('exploring');
    expect(state.currentStatueIndex).toBe(4);
    expect(state.statueOrder[state.currentStatueIndex]).toBe('ether');
    expect(state.playerPosition).toEqual({ x: 0, z: 4 });
  });

  it('correctly manages the Three Thirukkural Statues in Ether discovery', () => {
    useGameStore.setState({
      gamePhase: 'exploring',
      currentStatueIndex: 4,
    });

    const store = useGameStore.getState();
    expect(store.thirukkuralStatuesActivated).toEqual([false, false, false]);

    // Activate Statue 1
    store.activateThirukkuralStatue(0);
    expect(useGameStore.getState().thirukkuralStatuesActivated[0]).toBe(true);
    expect(useGameStore.getState().activeThirukkuralIndex).toBe(0);
    expect(VERIFIED_THIRUKKURALS[0].number).toBe(1);

    // Activate Statue 2
    store.activateThirukkuralStatue(1);
    expect(useGameStore.getState().thirukkuralStatuesActivated[1]).toBe(true);
    expect(useGameStore.getState().activeThirukkuralIndex).toBe(1);
    expect(VERIFIED_THIRUKKURALS[1].number).toBe(391);

    // Activate Statue 3
    store.activateThirukkuralStatue(2);
    expect(useGameStore.getState().thirukkuralStatuesActivated[2]).toBe(true);
    expect(useGameStore.getState().activeThirukkuralIndex).toBe(2);
    expect(VERIFIED_THIRUKKURALS[2].number).toBe(392);

    // All 3 activated
    const finalState = useGameStore.getState();
    expect(finalState.thirukkuralStatuesActivated.every(Boolean)).toBe(true);
  });

  it('completes the final Ether element and routes directly to report', () => {
    useGameStore.setState({
      gamePhase: 'exploring_ether',
      currentStatueIndex: 4,
    });

    useGameStore.getState().findStatue('ether');
    useGameStore.setState({ gamePhase: 'questions' });

    for (let i = 0; i < 5; i++) {
      useGameStore.getState().answerQuestion(`ether_${i + 1}`, 5);
      if (i < 4) useGameStore.getState().nextQuestion();
    }
    useGameStore.getState().completeStatue();

    // Ether is final statue (index 4) -> directly routes to report!
    expect(useGameStore.getState().gamePhase).toBe('report');
  });

  it('verifies earth shrine restoration mechanic', () => {
    useGameStore.setState({
      gamePhase: 'exploring',
      currentStatueIndex: 3,
      earthShrineRestored: false,
    });

    expect(useGameStore.getState().earthShrineRestored).toBe(false);
    useGameStore.getState().restoreEarthShrine();
    expect(useGameStore.getState().earthShrineRestored).toBe(true);
  });
});
