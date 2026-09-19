import { FullStructuredReport } from './reportDataGenerator';
import { PersonalityProfile } from './personalityPipeline';

const OLLAMA_URL = 'http://localhost:11434/api/chat';
const OLLAMA_MODEL = 'qwen3:8b';
const TIMEOUT_MS = 15000;

export interface AIGeneratedNarrative {
  soulPortrait: string;
  behavioralRhythm: string;
  growthHorizons: string;
  oraclesBlessing: string;
  source: 'ollama' | 'deterministic_fallback';
  rawNarrative: string;
}

/**
 * Builds the prompt for the local Ollama LLM.
 * Strictly constrains Ollama to interpret the psychometric metrics without fabricating scores or diagnosing.
 */
function buildPrompt(report: FullStructuredReport, profile: PersonalityProfile, playerName?: string): string {
  const name = playerName || 'Traveler';
  const traitsSummary = report.traits
    .map((t) => `- ${t.name} (${t.element}): Score ${t.rawScore}/100, Population Percentile ${t.percentile}th, Classification: ${t.level}`)
    .join('\n');

  return `You are the Ancient Oracle of PsyQuest.
Synthesize a profound, psychologically grounded, and poetic personal narrative for the traveler "${name}" who has harmonized the 5 Elemental Statues.

PSYCHOMETRIC BIG FIVE (OCEAN) SCORES (Empirically grounded from the IPIP Norms):
${traitsSummary}

DOMINANT ELEMENTAL RESONANCE:
- Primary: ${report.dominantTraits.primary.name} (${report.dominantTraits.primary.element.toUpperCase()})
- Secondary: ${report.dominantTraits.secondary.name} (${report.dominantTraits.secondary.element.toUpperCase()})
- Synergy: ${report.dominantTraits.synergyDescription}

COMPOSITE RESILIENCE METRICS:
- Mental Wellbeing Index: ${report.composites.mentalHealthLevel}/100
- Stress Resilience: ${report.composites.stressResilience}/100
- Emotional Intelligence: ${report.composites.emotionalIntelligence}/100
- Confidence Level: ${report.composites.confidenceLevel}/100

STRENGTHS:
${report.strengths.map((s) => `* ${s}`).join('\n')}

POTENTIAL GROWTH BLIND SPOTS:
${report.growthAreas.map((g) => `* ${g}`).join('\n')}

STRICT GUIDELINES:
1. DO NOT invent, recalculate, or contradict the numeric scores.
2. DO NOT make clinical or medical diagnoses (never say "You have depression", "You suffer from anxiety disorder", etc.). Use supportive, reflective, strengths-based language.
3. Weave the elemental metaphors (Water/Openness, Ether/Conscientiousness, Fire/Extraversion, Air/Agreeableness, Earth/Emotional Depth) naturally into the psychological insights.
4. Structure your response into EXACTLY four clear sections with markdown headers:
### 1. The Elemental Soul Portrait
### 2. Behavioral Rhythms & Daily Dynamics
### 3. Growth Horizons & Navigating Shadows
### 4. The Oracle's Blessing`;
}

/**
 * Generates an offline deterministic narrative if Ollama is unreachable.
 */
export function generateDeterministicNarrative(
  report: FullStructuredReport,
  profile: PersonalityProfile,
  playerName?: string
): AIGeneratedNarrative {
  const name = playerName || 'Seeker';
  const p1 = report.dominantTraits.primary;
  const p2 = report.dominantTraits.secondary;

  const soulPortrait = `Across the sacred grove, ${name}, your footsteps echo with the convergence of ${p1.name} and ${p2.name}. ` +
    `Governed by the essence of ${p1.element.toUpperCase()} and ${p2.element.toUpperCase()}, your psychological architecture bridges ` +
    `${p1.key === 'openness' ? 'boundless curiosity with conceptual depth' : p1.key === 'conscientiousness' ? 'methodical discipline with steadfast purpose' : p1.key === 'extraversion' ? 'radiant social passion with catalytic energy' : p1.key === 'agreeableness' ? 'empathetic harmony with relational trust' : 'perceptive vigilance with profound emotional depth'}. ` +
    `Standing at the ${p1.percentile}th population percentile in ${p1.name}, you carry a distinct presence that intuitively guides how you perceive challenges and envision futures.`;

  const behavioralRhythm = `In daily endeavors, your mind operates like a ${report.learningStyle.primaryStyle}. ` +
    `${report.learningStyle.cognitiveApproach} ` +
    `When working alongside peers, ${report.socialTendencies.communicationStyle.toLowerCase()} ` +
    `Your conflict resolution instinctively leans toward ${report.socialTendencies.conflictApproach.toLowerCase()} ` +
    `With an overall Mental Wellbeing Index of ${report.composites.mentalHealthLevel}/100 and Emotional Intelligence of ${report.composites.emotionalIntelligence}/100, ` +
    `you possess strong intrinsic anchors that sustain collaborative trust and operational focus.`;

  const growthHorizons = `Every elemental power casts an inner shadow when pushed to extremes. ` +
    `For you, the principal growth edge centers on: ${report.growthAreas[0] || 'maintaining sustainable energy boundaries'}. ` +
    `${report.emotionalStabilityAndStress.copingTendencies} ` +
    `Your known stress triggers often stem from ${report.emotionalStabilityAndStress.stressTriggers.join(', ').toLowerCase()}. ` +
    `By cultivating ${report.emotionalStabilityAndStress.resilienceMechanisms[0] || 'intentional pauses'}, you transform reactive strain into enduring self-mastery.`;

  const oraclesBlessing = `May the clarity of ${p1.element.toUpperCase()} illuminate your vision, and the grounding resilience of the Earth steady your steps. ` +
    `Remember that your personality is not a static monolith, but a living elemental landscape capable of perpetual growth. ` +
    `Go forward with confidence in your unique gifts, honoring both your quiet depths and your radiant potential.`;

  const rawNarrative = `### 1. The Elemental Soul Portrait\n\n${soulPortrait}\n\n### 2. Behavioral Rhythms & Daily Dynamics\n\n${behavioralRhythm}\n\n### 3. Growth Horizons & Navigating Shadows\n\n${growthHorizons}\n\n### 4. The Oracle's Blessing\n\n${oraclesBlessing}`;

  return {
    soulPortrait,
    behavioralRhythm,
    growthHorizons,
    oraclesBlessing,
    source: 'deterministic_fallback',
    rawNarrative,
  };
}

/**
 * Parses raw markdown output from Ollama into 4 distinct report sections.
 */
function parseOllamaSections(raw: string, fallback: AIGeneratedNarrative): AIGeneratedNarrative {
  try {
    const s1Match = raw.match(/###?\s*1[.\s]+([^\n]+)?\n([\s\S]*?)(?=###?\s*2|$)/i);
    const s2Match = raw.match(/###?\s*2[.\s]+([^\n]+)?\n([\s\S]*?)(?=###?\s*3|$)/i);
    const s3Match = raw.match(/###?\s*3[.\s]+([^\n]+)?\n([\s\S]*?)(?=###?\s*4|$)/i);
    const s4Match = raw.match(/###?\s*4[.\s]+([^\n]+)?\n([\s\S]*?)$/i);

    const soulPortrait = s1Match?.[2]?.trim() || fallback.soulPortrait;
    const behavioralRhythm = s2Match?.[2]?.trim() || fallback.behavioralRhythm;
    const growthHorizons = s3Match?.[2]?.trim() || fallback.growthHorizons;
    const oraclesBlessing = s4Match?.[2]?.trim() || fallback.oraclesBlessing;

    return {
      soulPortrait,
      behavioralRhythm,
      growthHorizons,
      oraclesBlessing,
      source: 'ollama',
      rawNarrative: raw,
    };
  } catch {
    return {
      ...fallback,
      rawNarrative: raw,
      source: 'ollama',
    };
  }
}

/**
 * Synthesizes the AI report narrative, attempting Ollama first with instant fallback.
 */
export async function generateAIReport(
  report: FullStructuredReport,
  profile: PersonalityProfile,
  playerName?: string
): Promise<AIGeneratedNarrative> {
  const fallback = generateDeterministicNarrative(report, profile, playerName);
  const prompt = buildPrompt(report, profile, playerName);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const res = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are the PsyQuest Oracle of Elements. Provide wise, psychologically grounded, non-diagnostic personality synthesis.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        stream: false,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`Ollama report synthesis returned HTTP ${res.status}. Using deterministic fallback.`);
      return fallback;
    }

    const data = await res.json();
    const content = data?.message?.content;

    if (!content || typeof content !== 'string') {
      console.warn('Ollama returned empty response. Using deterministic fallback.');
      return fallback;
    }

    return parseOllamaSections(content, fallback);
  } catch (err) {
    console.info('Ollama offline or request timed out. Using high-fidelity psychometric narrative fallback.');
    return fallback;
  }
}
