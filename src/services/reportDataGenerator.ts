import { PersonalityProfile, ScoredTrait } from './personalityPipeline';

export interface BehavioralScenario {
  scenario: string;
  tendency: string;
}

export interface WellbeingAction {
  title: string;
  category: 'mindfulness' | 'lifestyle' | 'social' | 'focus';
  description: string;
  benefit: string;
}

export interface FullStructuredReport {
  // 1. Big Five OCEAN Trait Breakdown
  traits: ScoredTrait[];
  // 2. Dominant Personality Traits
  dominantTraits: {
    primary: ScoredTrait;
    secondary: ScoredTrait;
    synergyDescription: string;
  };
  // 3. Key Strengths
  strengths: string[];
  // 4. Potential Growth Areas / Blind Spots
  growthAreas: string[];
  // 5. Behavioral Tendencies in Daily Scenarios
  behavioralTendencies: BehavioralScenario[];
  // 6. Learning Style and Problem Solving
  learningStyle: {
    primaryStyle: string;
    cognitiveApproach: string;
    strengthsInLearning: string;
    optimalEnvironment: string;
  };
  // 7. Social Tendencies and Interpersonal Style
  socialTendencies: {
    communicationStyle: string;
    conflictApproach: string;
    relationshipPacing: string;
    teamDynamics: string;
  };
  // 8. Emotional Stability and Stress Indicators
  emotionalStabilityAndStress: {
    emotionalStabilityScore: number;
    stressResilienceScore: number;
    stressTriggers: string[];
    resilienceMechanisms: string[];
    copingTendencies: string;
  };
  // 9. Mental-Wellbeing Observations (Non-clinical)
  wellbeingObservations: {
    overallState: string;
    energyBalance: string;
    cognitiveClarity: string;
    protectiveFactors: string[];
  };
  // 10. Practical, Actionable Wellbeing Recommendations
  wellbeingRecommendations: WellbeingAction[];
  // 11. Guidance on Seeking Professional Support
  professionalSupportGuidance: string;
  // 12. Relevant Type of Professional
  professionalSupportType: string;
  // 13. Specific Reason for Recommendation
  professionalSupportReason: string;
  // 14. Urgency Indicator
  urgencyIndicator: 'Low' | 'Moderate' | 'High';
  // 15. Safety & Educational Disclaimer
  disclaimer: string;

  // Overview summary & composites for legacy compatibility
  summary: string;
  composites: PersonalityProfile['composites'];
}

export function generateStructuredReport(profile: PersonalityProfile, playerName?: string): FullStructuredReport {
  const { traits, rawScores, emotionalStability, dominantTraits, composites } = profile;

  const openTrait = traits.find((t) => t.key === 'openness')!;
  const csnTrait = traits.find((t) => t.key === 'conscientiousness')!;
  const extTrait = traits.find((t) => t.key === 'extraversion')!;
  const agrTrait = traits.find((t) => t.key === 'agreeableness')!;
  const neuTrait = traits.find((t) => t.key === 'neuroticism')!;

  const p1 = dominantTraits[0] || openTrait;
  const p2 = dominantTraits[1] || csnTrait;

  // Generate synergy description
  const synergyDescription = `Your leading elemental resonance is driven by ${p1.name} and ${p2.name}. ` +
    `This fusion means your primary instinct to ${p1.key === 'openness' ? 'explore possibilities' : p1.key === 'conscientiousness' ? 'create structured order' : p1.key === 'extraversion' ? 'rally social energy' : p1.key === 'agreeableness' ? 'nurture shared harmony' : 'stay vigilant and deeply perceptive'} ` +
    `is harmonized with a secondary drive toward ${p2.key === 'openness' ? 'unconventional curiosity' : p2.key === 'conscientiousness' ? 'diligent follow-through' : p2.key === 'extraversion' ? 'expressive connection' : p2.key === 'agreeableness' ? 'empathetic consideration' : 'emotional depth'}.`;

  // Strengths tailored to high/balanced traits
  const strengths: string[] = [];
  if (rawScores.openness >= 60) {
    strengths.push('Divergent Conceptualization: Natural flair for abstract thinking, innovation, and seeing hidden connections.');
  }
  if (rawScores.conscientiousness >= 60) {
    strengths.push('Methodical Execution: Strong internal standard of discipline, dependability, and goal accountability.');
  }
  if (rawScores.extraversion >= 60) {
    strengths.push('Social Catalysis: High interpersonal warmth, persuasive charisma, and energy mobilization in groups.');
  }
  if (rawScores.agreeableness >= 60) {
    strengths.push('Empathetic Cohesion: Exceptional capacity for collaborative harmony, trust-building, and mutual validation.');
  }
  if (emotionalStability >= 60) {
    strengths.push('Composed Equanimity: High stress tolerance and steady psychological anchor during turbulent moments.');
  }
  if (rawScores.neuroticism >= 60) {
    strengths.push('Sensory & Risk Perceptiveness: Vigilant radar for emotional nuance, underlying tensions, and early problem detection.');
  }
  if (rawScores.openness < 40) {
    strengths.push('Pragmatic Realism: Anchored focus on proven, battle-tested solutions with high operational clarity.');
  }
  if (rawScores.agreeableness < 40) {
    strengths.push('Independent Candor: Uncompromising objectivity and ability to make tough, dispassionate decisions.');
  }
  // Ensure at least 4 strengths
  if (strengths.length < 4) {
    strengths.push('Adaptive Flexibility: Balancing multiple viewpoints and recalibrating when circumstances demand it.');
    strengths.push('Self-Reflective Depth: Willingness to examine inner motivations and refine personal values.');
  }

  // Growth areas / blind spots
  const growthAreas: string[] = [];
  if (rawScores.openness >= 80) {
    growthAreas.push('Idea Saturation: Risk of generating so many creative concepts that execution gets fragmented.');
  } else if (rawScores.openness < 35) {
    growthAreas.push('Routine Rigidity: Potential resistance to novel methods or ambiguity when standard processes change.');
  }

  if (rawScores.conscientiousness >= 80) {
    growthAreas.push('Perfectionist Fatigue: Tendency to over-engineer tasks or experience frustration when others are less systematic.');
  } else if (rawScores.conscientiousness < 35) {
    growthAreas.push('Execution Friction: Tendency to delay administrative routines or struggle with sustained follow-through on tedious tasks.');
  }

  if (rawScores.extraversion >= 80) {
    growthAreas.push('Stimulation Dependence: Difficulty staying engaged during solitary, low-stimulus work.');
  } else if (rawScores.extraversion < 35) {
    growthAreas.push('Social Hesitation: Holding back valuable thoughts in fast-paced group settings or under-communicating progress.');
  }

  if (rawScores.agreeableness >= 80) {
    growthAreas.push('Boundary Erosion: Reluctance to say "no" or voice necessary dissent to protect others\' comfort.');
  } else if (rawScores.agreeableness < 35) {
    growthAreas.push('Interpersonal Abrasiveness: Directness that may unintentionally alienate collaborators seeking reassurance.');
  }

  if (rawScores.neuroticism >= 65) {
    growthAreas.push('Rumination Cycles: Vulnerability to overthinking past interactions or anticipating worst-case scenarios.');
  } else if (rawScores.neuroticism < 25) {
    growthAreas.push('Risk Underestimation: Overlooking subtle emotional stressors or warning signs in high-stakes contexts.');
  }

  // Daily scenarios
  const behavioralTendencies: BehavioralScenario[] = [
    {
      scenario: 'High-Pressure Decision Making',
      tendency: emotionalStability >= 60
        ? 'Maintains an analytical pulse, filtering panic to focus on direct solution vectors.'
        : 'Experiences an immediate surge of internal tension, benefiting from deliberate pauses before reacting.',
    },
    {
      scenario: 'Collaborative Group Projects',
      tendency: rawScores.agreeableness >= 55
        ? 'Actively builds consensus, mediating differences and validating peer contributions.'
        : 'Prefers clear individual ownership boundaries and direct, unfiltered feedback over pleasantries.',
    },
    {
      scenario: 'Ambiguity & Sudden Changes',
      tendency: rawScores.openness >= 55
        ? 'Welcomes pivots as opportunities to experiment with new angles and workflows.'
        : 'Requires an explicit operational anchor and time to evaluate how the change affects established routines.',
    },
    {
      scenario: 'Daily Planning & Task Execution',
      tendency: rawScores.conscientiousness >= 55
        ? 'Relies on structured task hierarchies, calendars, and disciplined milestone check-ins.'
        : 'Works in organic bursts of inspiration, excelling under immediate deadlines rather than rigid schedules.',
    },
  ];

  // Learning style
  const primaryLearning = rawScores.openness >= 60
    ? (rawScores.conscientiousness >= 55 ? 'Conceptual Architect' : 'Exploratory Experimenter')
    : (rawScores.conscientiousness >= 55 ? 'Systematic Practitioner' : 'Pragmatic Tactician');

  const learningStyle = {
    primaryStyle: primaryLearning,
    cognitiveApproach: rawScores.openness >= 60
      ? 'Learns top-down through foundational principles, metaphors, and cross-domain connections.'
      : 'Learns bottom-up through step-by-step examples, practical drills, and concrete deliverables.',
    strengthsInLearning: rawScores.conscientiousness >= 50
      ? 'High retention discipline, systematic note-taking, and steady progress tracking.'
      : 'Rapid contextual absorption, intuitive pattern recognition, and flexibility.',
    optimalEnvironment: rawScores.extraversion >= 50
      ? 'Dynamic cohorts, active debates, and interactive workshop settings.'
      : 'Self-paced modules, deep-focus solitary reading, and uninterrupted thinking time.',
  };

  // Social tendencies
  const socialTendencies = {
    communicationStyle: rawScores.extraversion >= 55
      ? 'Expressive, real-time verbal processing, and energetic conversational pacing.'
      : 'Thoughtful, deliberate, and preferring asynchronous or written articulation.',
    conflictApproach: rawScores.agreeableness >= 55
      ? 'Collaborative de-escalation, empathy-first inquiry, and seeking win-win reconciliation.'
      : 'Fact-focused discourse, setting objective criteria, and addressing discrepancies head-on.',
    relationshipPacing: rawScores.extraversion >= 55
      ? 'Broad network with rapid initial rapport building across varied circles.'
      : 'Selective inner circle with deep, enduring bonds cultivated over extended time.',
    teamDynamics: rawScores.conscientiousness >= 55
      ? 'Anchor of accountability, organizing roles and ensuring commitments are met.'
      : 'Creative catalyst, offering flexible troubleshooting and spontaneous input.',
  };

  // Emotional stability & stress
  const stressTriggers: string[] = [];
  if (rawScores.neuroticism >= 55) {
    stressTriggers.push('Unclear expectations or unresolved interpersonal ambiguities');
    stressTriggers.push('Sudden sensory or cognitive overload without decompression time');
  }
  if (rawScores.conscientiousness >= 65) {
    stressTriggers.push('Disorganization, missed deadlines by team members, or loss of control over outcomes');
  }
  if (rawScores.agreeableness >= 65) {
    stressTriggers.push('Simmering team conflict, harsh criticism, or witnessing unfair treatment');
  }
  if (rawScores.extraversion >= 65) {
    stressTriggers.push('Protracted isolation or feeling unheard in decision-making circles');
  } else if (rawScores.extraversion < 40) {
    stressTriggers.push('Continuous back-to-back social obligations without solitary recovery windows');
  }
  if (stressTriggers.length === 0) {
    stressTriggers.push('Prolonged stagnation without meaningful creative challenge');
    stressTriggers.push('Micromanagement and excessive procedural friction');
  }

  const resilienceMechanisms: string[] = [];
  if (emotionalStability >= 55) {
    resilienceMechanisms.push('Steady cognitive reframing and emotional detachment from transient setbacks');
  } else {
    resilienceMechanisms.push('Conscious grounding exercises (e.g. diaphragmatic breathing or physical movement)');
  }
  if (rawScores.conscientiousness >= 50) {
    resilienceMechanisms.push('Breaking overwhelming problems down into discrete, actionable micro-steps');
  }
  if (rawScores.openness >= 50) {
    resilienceMechanisms.push('Reflective journaling and reframing obstacles as evolutionary learning curves');
  }
  if (rawScores.agreeableness >= 50) {
    resilienceMechanisms.push('Reaching out to trusted confidants for relational validation and perspective');
  }

  const emotionalStabilityAndStress = {
    emotionalStabilityScore: emotionalStability,
    stressResilienceScore: composites.stressResilience,
    stressTriggers: stressTriggers.slice(0, 4),
    resilienceMechanisms: resilienceMechanisms.slice(0, 4),
    copingTendencies: emotionalStability >= 60
      ? 'Naturally rebounds with steady perspective and internal emotional self-regulation.'
      : 'Benefits from intentional stress-buffer rituals and environmental predictability to prevent depletion.',
  };

  // Wellbeing observations
  const wellbeingObservations = {
    overallState: composites.mentalHealthLevel >= 70
      ? 'Vibrant and centered: Strong foundational coping resources and positive psychological momentum.'
      : composites.mentalHealthLevel >= 50
      ? 'Steady with fluctuating reserves: Good functional capacity with occasional vulnerability to peak loads.'
      : 'Elevated strain: Psychological bandwidth is stretched, indicating a need for dedicated restorative care.',
    energyBalance: rawScores.extraversion >= 55
      ? 'Thrives on interactive stimulation; monitor for burnout by ensuring quiet recovery pauses.'
      : 'Energy drains in crowded settings; thrives when prioritizing solitary recharge rituals.',
    cognitiveClarity: rawScores.conscientiousness >= 55 && emotionalStability >= 50
      ? 'High focus consistency and structured task progression under ordinary conditions.'
      : 'Creative fluidity with occasional susceptibility to mental fatigue when overextended.',
    protectiveFactors: [
      rawScores.agreeableness >= 50 ? 'Strong relational empathy and capacity for meaningful social support' : 'Independent inner resilience and self-reliance',
      rawScores.conscientiousness >= 50 ? 'Disciplined habits that sustain daily momentum' : 'Spontaneous adaptability and flexibility',
      rawScores.openness >= 50 ? 'Curiosity and reflective growth mindset' : 'Pragmatic grounding and realistic problem solving',
    ],
  };

  // Actionable recommendations
  const wellbeingRecommendations: WellbeingAction[] = [];
  if (rawScores.neuroticism >= 55 || emotionalStability < 50) {
    wellbeingRecommendations.push({
      title: 'Somatic Grounding & Physiological Sighs',
      category: 'mindfulness',
      description: 'Practice 3 cycles of double-inhale followed by an extended sigh exhale when noticing emotional elevation.',
      benefit: 'Quickly down-regulates the sympathetic nervous system and curbs rumination.',
    });
  }
  if (rawScores.conscientiousness >= 65) {
    wellbeingRecommendations.push({
      title: 'Deliberate "Unscheduled Time" Blocks',
      category: 'lifestyle',
      description: 'Designate two 45-minute blocks each week with zero agenda or productivity metrics.',
      benefit: 'Disrupts chronic perfectionism and restores spontaneous cognitive vitality.',
    });
  } else if (rawScores.conscientiousness < 45) {
    wellbeingRecommendations.push({
      title: 'Single-Focus 25-Minute Sprints',
      category: 'focus',
      description: 'Work on one priority task for 25 minutes with notifications silenced, followed by a 5-minute break.',
      benefit: 'Reduces executive fatigue and builds effortless completion momentum.',
    });
  }
  if (rawScores.extraversion < 45) {
    wellbeingRecommendations.push({
      title: 'Protected Solitude Windows',
      category: 'lifestyle',
      description: 'Protect 60 minutes of uninterrupted alone time after major social or collaborative events.',
      benefit: 'Prevents sensory depletion and replenishes introverted cognitive energy.',
    });
  } else {
    wellbeingRecommendations.push({
      title: 'Intentional Co-Working & Social Check-Ins',
      category: 'social',
      description: 'Schedule a brief mid-day touchpoint or co-working session with a peer.',
      benefit: 'Channels extroverted vitality and elevates collaborative motivation.',
    });
  }
  if (rawScores.openness >= 60) {
    wellbeingRecommendations.push({
      title: 'Creative Journaling & Thought Unloading',
      category: 'mindfulness',
      description: 'Spend 10 minutes free-writing ideas or reflections before sleep.',
      benefit: 'Integrates complex daily insights and clears the mental cache for restful sleep.',
    });
  } else {
    wellbeingRecommendations.push({
      title: 'Nature Walk with Sensory Attunement',
      category: 'lifestyle',
      description: 'Take a 15-minute walk noticing 5 distinct sensory details in the natural environment.',
      benefit: 'Grounds cognitive attention and relieves daily mental strain.',
    });
  }

  // Professional support indicators
  let urgencyIndicator: 'Low' | 'Moderate' | 'High' = 'Low';
  let professionalSupportType = 'Personal Growth Coach or Executive Mentor';
  let professionalSupportReason = 'Your emotional stability and stress resilience profiles indicate strong self-regulation. Working with a development coach can help you channel your dominant strengths toward meaningful goals.';
  let professionalSupportGuidance = 'Professional support is an empowering asset for high-functioning individuals seeking to expand their leadership and creative limits.';

  if (rawScores.neuroticism >= 75 || emotionalStability <= 25 || composites.stressResilience <= 30) {
    urgencyIndicator = 'High';
    professionalSupportType = 'Licensed Clinical Psychologist or Psychotherapist';
    professionalSupportReason = 'Your profile suggests significant current vulnerability to emotional overwhelm, acute stress, or recurring rumination. Connecting with a licensed professional will provide specialized tools to stabilize your emotional baseline and develop personalized coping protocols.';
    professionalSupportGuidance = 'Seeking professional guidance at this juncture is a wise, proactive investment in your long-term health and stability.';
  } else if (rawScores.neuroticism >= 58 || composites.stressResilience <= 48) {
    urgencyIndicator = 'Moderate';
    professionalSupportType = 'Wellbeing Counselor or Cognitive-Behavioral Specialist';
    professionalSupportReason = 'You report notable fluctuations in emotional energy or recurring stress in demanding situations. A counseling professional can help identify early triggers, establish healthy relational boundaries, and strengthen your resilience toolkit.';
    professionalSupportGuidance = 'Speaking with a professional counselor can clarify recurring patterns and prevent temporary stress from hardening into burnout.';
  }

  const nameGreeting = playerName ? `${playerName}, your` : 'Your';
  const summary = `${nameGreeting} PsyQuest journey reveals a dominant elemental alignment with ${p1.name} (${p1.level}) and ${p2.name} (${p2.level}). With an overall Mental Wellbeing Index of ${composites.mentalHealthLevel}/100 and Stress Resilience of ${composites.stressResilience}/100, your psychological architecture exhibits strong capacity for ${p1.key === 'openness' ? 'innovative exploration' : p1.key === 'conscientiousness' ? 'focused achievement' : p1.key === 'extraversion' ? 'social leadership' : p1.key === 'agreeableness' ? 'collaborative empathy' : 'perceptive sensitivity'}.`;

  const disclaimer = 'This assessment is provided strictly for educational, personal insight, and self-reflection purposes. It does not provide medical, clinical, or psychiatric diagnoses. If you are experiencing persistent distress, crisis, or mental health challenges, please reach out to a licensed healthcare practitioner or local crisis helpline.';

  return {
    traits,
    dominantTraits: {
      primary: p1,
      secondary: p2,
      synergyDescription,
    },
    strengths,
    growthAreas,
    behavioralTendencies,
    learningStyle,
    socialTendencies,
    emotionalStabilityAndStress,
    wellbeingObservations,
    wellbeingRecommendations: wellbeingRecommendations.slice(0, 4),
    professionalSupportGuidance,
    professionalSupportType,
    professionalSupportReason,
    urgencyIndicator,
    disclaimer,
    summary,
    composites,
  };
}
