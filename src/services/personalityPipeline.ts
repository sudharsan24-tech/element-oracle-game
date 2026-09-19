import { ElementType, StatueProgress } from '@/store/gameStore';

export interface TraitNorm {
  mean: number;
  std: number;
  median?: number;
}

// Empirical population norms derived from 603,322 validated IPIP-FFM responses
export const IPIP_POPULATION_NORMS: Record<string, TraitNorm> = {
  openness: { mean: 73.47, std: 15.46, median: 75.0 },
  conscientiousness: { mean: 58.56, std: 18.48, median: 57.5 },
  extraversion: { mean: 47.85, std: 22.78, median: 47.5 },
  agreeableness: { mean: 68.97, std: 18.41, median: 72.5 },
  neuroticism: { mean: 52.03, std: 21.52, median: 52.5 },
  emotional_stability: { mean: 47.97, std: 21.52, median: 47.5 },
};

export type PsychometricLevel = 'Very Low' | 'Low' | 'Moderate' | 'High' | 'Very High';

export interface ScoredTrait {
  name: 'Openness' | 'Conscientiousness' | 'Extraversion' | 'Agreeableness' | 'Neuroticism';
  key: 'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'neuroticism';
  element: ElementType;
  rawScore: number; // 0-100
  percentile: number; // 1-99
  level: PsychometricLevel;
  description: string;
}

export interface PersonalityProfile {
  traits: ScoredTrait[];
  rawScores: Record<string, number>;
  emotionalStability: number; // 100 - neuroticism
  dominantTraits: ScoredTrait[]; // Top 2 highest scoring traits
  composites: {
    mentalHealthLevel: number;
    confidenceLevel: number;
    stressResilience: number;
    emotionalIntelligence: number;
  };
  dataQuality: {
    totalQuestionsAnswered: number;
    completionPercentage: number;
  };
}

/**
 * Standard Abramowitz & Stegun erf approximation for normal CDF calculation.
 */
export function erf(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);

  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-absX * absX);

  return sign * y;
}

/**
 * Computes population percentile rank (1-99) using Gaussian cumulative distribution.
 */
export function calculatePercentile(score: number, mean: number, std: number): number {
  if (std <= 0) return 50;
  const z = (score - mean) / (std * Math.SQRT2);
  const percentile = 0.5 * (1 + erf(z)) * 100;
  return Math.round(Math.max(1, Math.min(99, percentile)));
}

/**
 * Classifies a normalized 0-100 score into a standard psychometric category.
 */
export function classifyTraitLevel(score: number): PsychometricLevel {
  if (score < 20) return 'Very Low';
  if (score < 40) return 'Low';
  if (score < 60) return 'Moderate';
  if (score < 80) return 'High';
  return 'Very High';
}

const TRAIT_DESCRIPTIONS: Record<string, Record<PsychometricLevel, string>> = {
  openness: {
    'Very Low': 'Strong preference for familiar, concrete routines and conventional, tested methods.',
    'Low': 'Practical and grounded, favoring predictability and tangible evidence over abstract theories.',
    'Moderate': 'Harmonious balance between creative exploration and down-to-earth practicality.',
    'High': 'Intellectually curious, imaginative, and actively appreciative of novel artistic or conceptual insights.',
    'Very High': 'Visionary and deeply innovative, constantly pursuing unconventional ideas and creative discovery.',
  },
  conscientiousness: {
    'Very Low': 'Spontaneous and unstructured, preferring immediate adaptability over meticulous planning.',
    'Low': 'Relaxed with routines and deadlines, prioritizing flexibility over rigorous systematic order.',
    'Moderate': 'Adaptable and dependable, balancing necessary structure with situational spontaneity.',
    'High': 'Systematic, reliable, and goal-directed, maintaining discipline and thoughtful preparation.',
    'Very High': 'Meticulously organized, exceptionally disciplined, and unwavering in execution standards.',
  },
  extraversion: {
    'Very Low': 'Deeply reflective and solitary, drawing profound energy from quiet interior reflection.',
    'Low': 'Reserved and introspective, preferring small, intimate gatherings over large social crowds.',
    'Moderate': 'Ambivert rhythm, moving comfortably between engaging social spaces and restorative solitude.',
    'High': 'Enthusiastic, outgoing, and socially energized, initiating connection with warmth and ease.',
    'Very High': 'Dynamic, expressive, and magnetic, thriving at the center of group endeavors and lively dialogues.',
  },
  agreeableness: {
    'Very Low': 'Highly autonomous, skeptical, and fiercely competitive, questioning external consensus.',
    'Low': 'Guarded and candid, maintaining firm boundaries and prioritizing objective truth over comfort.',
    'Moderate': 'Diplomatic yet discerning, blending collaborative warmth with healthy self-advocacy.',
    'High': 'Empathetic, trusting, and cooperative, prioritizing relational harmony and mutual support.',
    'Very High': 'Deeply altruistic, compassionate, and forgiving, naturally centering the wellbeing of others.',
  },
  neuroticism: {
    'Very Low': 'Exceptional emotional composure and grounded equanimity even amidst crisis.',
    'Low': 'Calm and resilient, recovering swiftly from unexpected stressors and emotional turbulence.',
    'Moderate': 'Standard emotional range, experiencing typical fluctuations in response to daily pressures.',
    'High': 'Emotionally sensitive and perceptive, with a heightened vulnerability to worry and stress.',
    'Very High': 'Intensely reactive to stressors, experiencing frequent emotional overwhelm and rumination.',
  },
};

export const ELEMENT_TO_TRAIT: Record<ElementType, 'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'neuroticism'> = {
  water: 'openness',
  ether: 'conscientiousness',
  fire: 'extraversion',
  air: 'agreeableness',
  earth: 'neuroticism',
};

export const TRAIT_NAMES: ('Openness' | 'Conscientiousness' | 'Extraversion' | 'Agreeableness' | 'Neuroticism')[] = [
  'Openness',
  'Conscientiousness',
  'Extraversion',
  'Agreeableness',
  'Neuroticism',
];

/**
 * Calculates psychometric OCEAN personality profile from statue answers.
 */
export function generatePersonalityProfile(
  statueProgress: Record<ElementType, StatueProgress>,
  chatScores?: Partial<Record<'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'neuroticism', number>> | null
): PersonalityProfile {
  let totalAnswered = 0;
  const rawScores: Record<'openness' | 'conscientiousness' | 'extraversion' | 'agreeableness' | 'neuroticism', number> = {
    openness: 50,
    conscientiousness: 50,
    extraversion: 50,
    agreeableness: 50,
    neuroticism: 50,
  };

  for (const element of Object.keys(statueProgress) as ElementType[]) {
    const progress = statueProgress[element];
    const traitKey = ELEMENT_TO_TRAIT[element];
    const answers = progress?.questionsAnswered || [];

    if (answers.length > 0) {
      totalAnswered += answers.length;
      let sum = 0;
      for (const a of answers) {
        sum += typeof a.value === 'number' ? a.value : 3;
      }
      const meanVal = sum / answers.length;
      // Convert Likert 1-5 to normalized 0-100: ((mean - 1) / 4) * 100
      const score = ((meanVal - 1.0) / 4.0) * 100.0;
      rawScores[traitKey] = Math.round(Math.max(0, Math.min(100, score)));
    }
  }

  // If chat-derived ML scores exist, blend with 70% questionnaire / 30% chat weighting
  if (chatScores) {
    for (const key of Object.keys(rawScores) as (keyof typeof rawScores)[]) {
      if (typeof chatScores[key] === 'number') {
        const blended = rawScores[key] * 0.70 + (chatScores[key] as number) * 0.30;
        rawScores[key] = Math.round(Math.max(0, Math.min(100, blended)));
      }
    }
  }

  const emotionalStability = Math.round(Math.max(0, Math.min(100, 100 - rawScores.neuroticism)));

  // Calculate trait objects with normative percentiles
  const traits: ScoredTrait[] = [
    {
      name: 'Openness',
      key: 'openness',
      element: 'water',
      rawScore: rawScores.openness,
      percentile: calculatePercentile(rawScores.openness, IPIP_POPULATION_NORMS.openness.mean, IPIP_POPULATION_NORMS.openness.std),
      level: classifyTraitLevel(rawScores.openness),
      description: TRAIT_DESCRIPTIONS.openness[classifyTraitLevel(rawScores.openness)],
    },
    {
      name: 'Conscientiousness',
      key: 'conscientiousness',
      element: 'ether',
      rawScore: rawScores.conscientiousness,
      percentile: calculatePercentile(rawScores.conscientiousness, IPIP_POPULATION_NORMS.conscientiousness.mean, IPIP_POPULATION_NORMS.conscientiousness.std),
      level: classifyTraitLevel(rawScores.conscientiousness),
      description: TRAIT_DESCRIPTIONS.conscientiousness[classifyTraitLevel(rawScores.conscientiousness)],
    },
    {
      name: 'Extraversion',
      key: 'extraversion',
      element: 'fire',
      rawScore: rawScores.extraversion,
      percentile: calculatePercentile(rawScores.extraversion, IPIP_POPULATION_NORMS.extraversion.mean, IPIP_POPULATION_NORMS.extraversion.std),
      level: classifyTraitLevel(rawScores.extraversion),
      description: TRAIT_DESCRIPTIONS.extraversion[classifyTraitLevel(rawScores.extraversion)],
    },
    {
      name: 'Agreeableness',
      key: 'agreeableness',
      element: 'air',
      rawScore: rawScores.agreeableness,
      percentile: calculatePercentile(rawScores.agreeableness, IPIP_POPULATION_NORMS.agreeableness.mean, IPIP_POPULATION_NORMS.agreeableness.std),
      level: classifyTraitLevel(rawScores.agreeableness),
      description: TRAIT_DESCRIPTIONS.agreeableness[classifyTraitLevel(rawScores.agreeableness)],
    },
    {
      name: 'Neuroticism',
      key: 'neuroticism',
      element: 'earth',
      rawScore: rawScores.neuroticism,
      percentile: calculatePercentile(rawScores.neuroticism, IPIP_POPULATION_NORMS.neuroticism.mean, IPIP_POPULATION_NORMS.neuroticism.std),
      level: classifyTraitLevel(rawScores.neuroticism),
      description: TRAIT_DESCRIPTIONS.neuroticism[classifyTraitLevel(rawScores.neuroticism)],
    },
  ];

  // Dominant traits sorted by raw score
  const sortedByScore = [...traits].sort((a, b) => b.rawScore - a.rawScore);
  const dominantTraits = [sortedByScore[0], sortedByScore[1]];

  // Standard composite indicators
  const stressResilience = Math.round(
    Math.max(0, Math.min(100, emotionalStability * 0.50 + rawScores.conscientiousness * 0.30 + rawScores.openness * 0.20))
  );

  const confidenceLevel = Math.round(
    Math.max(0, Math.min(100, rawScores.extraversion * 0.45 + emotionalStability * 0.35 + rawScores.conscientiousness * 0.20))
  );

  const emotionalIntelligence = Math.round(
    Math.max(0, Math.min(100, rawScores.agreeableness * 0.40 + rawScores.openness * 0.30 + emotionalStability * 0.20 + rawScores.extraversion * 0.10))
  );

  const mentalHealthLevel = Math.round(
    Math.max(0, Math.min(100, emotionalStability * 0.35 + rawScores.agreeableness * 0.25 + rawScores.conscientiousness * 0.20 + rawScores.extraversion * 0.10 + rawScores.openness * 0.10))
  );

  return {
    traits,
    rawScores,
    emotionalStability,
    dominantTraits,
    composites: {
      mentalHealthLevel,
      confidenceLevel,
      stressResilience,
      emotionalIntelligence,
    },
    dataQuality: {
      totalQuestionsAnswered: totalAnswered,
      completionPercentage: Math.round((totalAnswered / 25) * 100),
    },
  };
}
