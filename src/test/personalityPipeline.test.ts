import { describe, it, expect } from 'vitest';
import {
  generatePersonalityProfile,
  calculatePercentile,
  classifyTraitLevel,
  IPIP_POPULATION_NORMS,
} from '../services/personalityPipeline';
import { generateStructuredReport } from '../services/reportDataGenerator';
import { generateDeterministicNarrative } from '../services/aiReportGenerator';
import { ElementType, StatueProgress } from '../store/gameStore';

function createMockStatueProgress(answerValue: number): Record<ElementType, StatueProgress> {
  const elements: ElementType[] = ['water', 'fire', 'air', 'earth', 'ether'];
  const progress: Partial<Record<ElementType, StatueProgress>> = {};

  for (const el of elements) {
    progress[el] = {
      completed: true,
      score: answerValue * 20,
      questionsAnswered: [
        { questionId: `${el}_1`, value: answerValue },
        { questionId: `${el}_2`, value: answerValue },
        { questionId: `${el}_3`, value: answerValue },
        { questionId: `${el}_4`, value: answerValue },
        { questionId: `${el}_5`, value: answerValue },
      ],
    };
  }

  return progress as Record<ElementType, StatueProgress>;
}

describe('Psychometric Personality Pipeline', () => {
  it('calculates 0-100 scores accurately for neutral answers (3s)', () => {
    const neutralProgress = createMockStatueProgress(3);
    const profile = generatePersonalityProfile(neutralProgress);

    // ((3 - 1) / 4) * 100 = 50
    expect(profile.rawScores.openness).toBe(50);
    expect(profile.rawScores.conscientiousness).toBe(50);
    expect(profile.rawScores.extraversion).toBe(50);
    expect(profile.rawScores.agreeableness).toBe(50);
    expect(profile.rawScores.neuroticism).toBe(50);
    expect(profile.emotionalStability).toBe(50);

    for (const trait of profile.traits) {
      expect(trait.rawScore).toBe(50);
      expect(trait.level).toBe('Moderate');
      expect(trait.percentile).toBeGreaterThanOrEqual(1);
      expect(trait.percentile).toBeLessThanOrEqual(99);
    }
  });

  it('calculates 100 for all-maximum answers (5s)', () => {
    const maxProgress = createMockStatueProgress(5);
    const profile = generatePersonalityProfile(maxProgress);

    expect(profile.rawScores.openness).toBe(100);
    expect(profile.rawScores.conscientiousness).toBe(100);
    expect(profile.rawScores.extraversion).toBe(100);
    expect(profile.rawScores.agreeableness).toBe(100);
    expect(profile.rawScores.neuroticism).toBe(100);
    expect(profile.emotionalStability).toBe(0); // 100 - neuroticism

    expect(classifyTraitLevel(100)).toBe('Very High');
    expect(classifyTraitLevel(0)).toBe('Very Low');
  });

  it('calculates 0 for all-minimum answers (1s)', () => {
    const minProgress = createMockStatueProgress(1);
    const profile = generatePersonalityProfile(minProgress);

    expect(profile.rawScores.openness).toBe(0);
    expect(profile.rawScores.conscientiousness).toBe(0);
    expect(profile.rawScores.extraversion).toBe(0);
    expect(profile.rawScores.agreeableness).toBe(0);
    expect(profile.rawScores.neuroticism).toBe(0);
    expect(profile.emotionalStability).toBe(100);
  });

  it('handles missing or empty answers gracefully with 50 defaults', () => {
    const emptyProgress = {
      water: { completed: false, score: 0, questionsAnswered: [] },
      fire: { completed: false, score: 0, questionsAnswered: [] },
      air: { completed: false, score: 0, questionsAnswered: [] },
      earth: { completed: false, score: 0, questionsAnswered: [] },
      ether: { completed: false, score: 0, questionsAnswered: [] },
    };

    const profile = generatePersonalityProfile(emptyProgress);
    expect(profile.rawScores.openness).toBe(50);
    expect(profile.dataQuality.totalQuestionsAnswered).toBe(0);
    expect(profile.dataQuality.completionPercentage).toBe(0);
  });

  it('calculates accurate normative percentiles using Gaussian CDF', () => {
    // Score equal to population mean should be ~50th percentile
    const opennessMean = IPIP_POPULATION_NORMS.openness.mean;
    const opennessStd = IPIP_POPULATION_NORMS.openness.std;
    const pMean = calculatePercentile(opennessMean, opennessMean, opennessStd);
    expect(pMean).toBe(50);

    // Score 2 std above mean should be ~98th percentile
    const pHigh = calculatePercentile(opennessMean + 2 * opennessStd, opennessMean, opennessStd);
    expect(pHigh).toBeGreaterThanOrEqual(97);

    // Score 2 std below mean should be ~2nd percentile
    const pLow = calculatePercentile(opennessMean - 2 * opennessStd, opennessMean, opennessStd);
    expect(pLow).toBeLessThanOrEqual(3);
  });
});

describe('Report Data Generator (15 Structured Sections)', () => {
  it('generates all 15 required sections and adheres to non-diagnostic standards', () => {
    const progress = createMockStatueProgress(4);
    const profile = generatePersonalityProfile(progress);
    const report = generateStructuredReport(profile, 'Aria');

    // 1. Big Five OCEAN Trait Breakdown
    expect(report.traits).toHaveLength(5);
    for (const t of report.traits) {
      expect(t.rawScore).toBe(75);
      expect(t.percentile).toBeGreaterThan(0);
      expect(t.level).toBe('High');
      expect(t.description).toBeTruthy();
    }

    // 2. Dominant Personality Traits
    expect(report.dominantTraits.primary).toBeDefined();
    expect(report.dominantTraits.secondary).toBeDefined();
    expect(report.dominantTraits.synergyDescription).toContain('elemental resonance');

    // 3. Key Strengths
    expect(report.strengths.length).toBeGreaterThanOrEqual(4);

    // 4. Potential Growth Areas / Blind Spots
    expect(report.growthAreas.length).toBeGreaterThanOrEqual(1);

    // 5. Behavioral Tendencies in Daily Scenarios
    expect(report.behavioralTendencies.length).toBeGreaterThanOrEqual(4);

    // 6. Learning Style
    expect(report.learningStyle.primaryStyle).toBeTruthy();
    expect(report.learningStyle.cognitiveApproach).toBeTruthy();

    // 7. Social Tendencies
    expect(report.socialTendencies.communicationStyle).toBeTruthy();
    expect(report.socialTendencies.conflictApproach).toBeTruthy();

    // 8. Emotional Stability and Stress Indicators
    expect(report.emotionalStabilityAndStress.stressTriggers.length).toBeGreaterThanOrEqual(1);
    expect(report.emotionalStabilityAndStress.resilienceMechanisms.length).toBeGreaterThanOrEqual(1);

    // 9. Mental-Wellbeing Observations (non-clinical)
    expect(report.wellbeingObservations.overallState).toBeTruthy();
    expect(report.wellbeingObservations.protectiveFactors.length).toBeGreaterThanOrEqual(1);

    // 10. Practical, Actionable Wellbeing Recommendations
    expect(report.wellbeingRecommendations.length).toBeGreaterThanOrEqual(2);

    // 11. Guidance on Seeking Professional Support
    expect(report.professionalSupportGuidance).toBeTruthy();

    // 12. Relevant Type of Professional
    expect(report.professionalSupportType).toBeTruthy();

    // 13. Specific Reason for Recommendation
    expect(report.professionalSupportReason).toBeTruthy();

    // 14. Urgency Indicator
    expect(['Low', 'Moderate', 'High']).toContain(report.urgencyIndicator);

    // 15. Safety & Educational Disclaimer
    expect(report.disclaimer).toContain('educational');
    expect(report.disclaimer).toContain('not provide medical, clinical, or psychiatric diagnoses');
  });

  it('triggers High urgency indicator when neuroticism is high and resilience is low', () => {
    // Custom progress: Earth (Neuroticism) is 5, others are 1
    const stressedProgress: Record<ElementType, StatueProgress> = {
      water: { completed: true, score: 0, questionsAnswered: [{ questionId: 'w1', value: 1 }] },
      ether: { completed: true, score: 0, questionsAnswered: [{ questionId: 'e1', value: 1 }] },
      fire: { completed: true, score: 0, questionsAnswered: [{ questionId: 'f1', value: 1 }] },
      air: { completed: true, score: 0, questionsAnswered: [{ questionId: 'a1', value: 1 }] },
      earth: { completed: true, score: 100, questionsAnswered: [{ questionId: 'ea1', value: 5 }] },
    };

    const profile = generatePersonalityProfile(stressedProgress);
    const report = generateStructuredReport(profile, 'TestUser');

    expect(report.urgencyIndicator).toBe('High');
    expect(report.professionalSupportType).toContain('Licensed Clinical Psychologist');
  });
});

describe('AI Report Generator Deterministic Narrative', () => {
  it('synthesizes evocative 4-part narrative offline without clinical jargon', () => {
    const progress = createMockStatueProgress(4);
    const profile = generatePersonalityProfile(progress);
    const report = generateStructuredReport(profile, 'Kaelen');
    const narrative = generateDeterministicNarrative(report, profile, 'Kaelen');

    expect(narrative.source).toBe('deterministic_fallback');
    expect(narrative.soulPortrait).toContain('Kaelen');
    expect(narrative.behavioralRhythm).toBeTruthy();
    expect(narrative.growthHorizons).toBeTruthy();
    expect(narrative.oraclesBlessing).toBeTruthy();
    // Non-diagnostic check
    expect(narrative.rawNarrative.toLowerCase()).not.toContain('depressive disorder');
    expect(narrative.rawNarrative.toLowerCase()).not.toContain('schizophrenia');
  });
});
