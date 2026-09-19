import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore, ElementType } from '@/store/gameStore';
import {
  calculatePersonalityReport,
  TraitScore,
  MLPersonalityScores,
} from '@/utils/personalityAnalysis';
import { generateHealthRecommendations } from '@/utils/healthRecommendations';
import { HealthRecommendationPanel } from './HealthRecommendationPanel';
import { supabase } from '@/integrations/supabase/client';
import { analyzeChatWithML } from '@/lib/mlApi';

const elementStyles: Record<
  ElementType,
  { bg: string; text: string; border: string }
> = {
  water: {
    bg: 'bg-water/10',
    text: 'text-water',
    border: 'border-water/30',
  },
  fire: {
    bg: 'bg-fire/10',
    text: 'text-fire',
    border: 'border-fire/30',
  },
  air: {
    bg: 'bg-air/10',
    text: 'text-air',
    border: 'border-air/30',
  },
  earth: {
    bg: 'bg-earth/10',
    text: 'text-earth',
    border: 'border-earth/30',
  },
  ether: {
    bg: 'bg-ether/10',
    text: 'text-ether',
    border: 'border-ether/30',
  },
};

const traitElements: Record<string, ElementType> = {
  Openness: 'water',
  Extraversion: 'fire',
  Agreeableness: 'air',
  Neuroticism: 'earth',
  Conscientiousness: 'ether',
};

export function PersonalityReport() {
  const {
    gamePhase,
    statueProgress,
    resetGame,
    playerInfo,
    chatHistory,
  } = useGameStore();

  const savedRef = useRef(false);
  const mlRequestedRef = useRef(false);

  const [mlScores, setMlScores] =
    useState<MLPersonalityScores | null>(null);

  const [mlLoading, setMlLoading] = useState(false);

  /*
   * IMPORTANT:
   * finalReport is deliberately stored in state.
   *
   * Once it is created, the report will NOT be recalculated
   * when chatHistory or other game state changes.
   */
  const [finalReport, setFinalReport] =
    useState<ReturnType<typeof calculatePersonalityReport> | null>(null);

  /*
   * Run ML analysis only once when the player reaches
   * the personality report.
   */
  useEffect(() => {
    if (gamePhase !== 'report') {
      return;
    }

    if (mlRequestedRef.current) {
      return;
    }

    mlRequestedRef.current = true;
    setMlLoading(true);

    analyzeChatWithML(chatHistory)
      .then((scores) => {
        if (scores) {
          console.log('ML personality scores:', scores);

          setMlScores(scores);

          /*
           * Create the FINAL personality report exactly once.
           * After this point, clicking AI Companion or changing
           * chat state cannot modify this report.
           */
          const generatedReport =
            calculatePersonalityReport(
              statueProgress,
              scores
            );

          setFinalReport(generatedReport);
        } else {
          /*
           * ML unavailable:
           * fall back to the original game-based analysis.
           */
          console.warn(
            'ML personality analysis returned no scores. Using game answers instead.'
          );

          const fallbackReport =
            calculatePersonalityReport(
              statueProgress,
              null
            );

          setFinalReport(fallbackReport);
        }
      })
      .catch((error) => {
        console.error(
          'Failed to analyze personality with ML:',
          error
        );

        /*
         * If ML/Ollama fails, do NOT leave the user stuck.
         * Use the original game-based personality analysis.
         */
        const fallbackReport =
          calculatePersonalityReport(
            statueProgress,
            null
          );

        setFinalReport(fallbackReport);
      })
      .finally(() => {
        setMlLoading(false);
      });
  }, [gamePhase, chatHistory, statueProgress]);

  /*
   * Save the EXACT final report that the user sees.
   *
   * This only runs after finalReport has been created.
   */
  useEffect(() => {
    if (
      gamePhase !== 'report' ||
      !finalReport ||
      !playerInfo ||
      mlLoading ||
      savedRef.current
    ) {
      return;
    }

    savedRef.current = true;

    const recommendations =
      generateHealthRecommendations(finalReport);

    const oceanScores: Record<string, number> = {};

    finalReport.traits.forEach((trait) => {
      oceanScores[trait.trait.toLowerCase()] =
        trait.score;
    });

    supabase
      .from('game_sessions')
      .insert([
        {
          player_name: playerInfo.name,
          player_age: playerInfo.age,
          player_institution: playerInfo.institution,

          ocean_scores: oceanScores as any,

          mental_health_level:
            finalReport.mentalHealthLevel,

          confidence_level:
            finalReport.confidenceLevel,

          stress_resilience:
            finalReport.stressResilience,

          emotional_intelligence:
            finalReport.emotionalIntelligence,

          urgency_level:
            recommendations.urgencyLevel,

          full_report: {
            traits: finalReport.traits,

            summary: finalReport.summary,

            strengths: finalReport.strengths,

            growthAreas: finalReport.growthAreas,

            chatMessageCount:
              chatHistory.filter(
                (message) =>
                  message.role === 'user'
              ).length,

            mlAnalysisUsed:
              mlScores !== null,

            recommendations: {
              primary:
                recommendations
                  .primaryRecommendation
                  .category,

              urgency:
                recommendations.urgencyLevel,

              assessment:
                recommendations.overallAssessment,
            },
          } as any,
        },
      ])
      .then(({ error }) => {
        if (error) {
          console.error(
            'Failed to save session:',
            error
          );
        }
      });
  }, [
    gamePhase,
    finalReport,
    playerInfo,
    chatHistory,
    mlLoading,
    mlScores,
  ]);

  /*
   * Reset everything when starting a new journey.
   */
  useEffect(() => {
    if (gamePhase !== 'report') {
      mlRequestedRef.current = false;
      savedRef.current = false;

      setMlScores(null);
      setMlLoading(false);
      setFinalReport(null);
    }
  }, [gamePhase]);

  /*
   * Do not show the actual report until ML analysis
   * has completed and the final report has been created.
   */
  if (gamePhase !== 'report') {
    return null;
  }

  if (mlLoading || !finalReport) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <motion.div
          className="text-center px-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.div
            className="text-5xl mb-6"
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.7, 1, 0.7],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
            }}
          >
            ✨
          </motion.div>

          <h2 className="text-3xl font-display text-foreground mb-3">
            Analyzing Your Journey...
          </h2>

          <p className="text-muted-foreground font-body max-w-md mx-auto">
            Our AI is analyzing your personality patterns
            and preparing your final report.
          </p>
        </motion.div>
      </div>
    );
  }

  /*
   * From this point onward, finalReport is frozen for
   * this report session.
   */
  const report = finalReport;

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      <div className="min-h-screen py-12 px-4">

        <motion.div
          className="max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >

          {/* Header */}
          <div className="text-center mb-12">

            <motion.h1
              className="text-4xl md:text-5xl font-display text-foreground mb-4 shimmer-text"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              Your Soul's Journey Revealed
            </motion.h1>

            {playerInfo && (
              <motion.p
                className="text-lg text-primary font-display mb-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                {playerInfo.name} • Age {playerInfo.age} •{' '}
                {playerInfo.institution}
              </motion.p>
            )}

            <motion.p
              className="text-xl text-muted-foreground font-body"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              The five elemental spirits have spoken. Here is the truth they uncovered.
            </motion.p>

            {mlScores && (
              <motion.p
                className="mt-4 text-sm text-muted-foreground font-body"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                ✨ Personality analysis enhanced using AI conversation patterns.
              </motion.p>
            )}

          </div>

          {/* Summary */}
          <motion.div
            className="glass-panel p-8 rounded-2xl mb-8"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <p className="text-lg font-body text-foreground leading-relaxed text-center">
              {report.summary}
            </p>
          </motion.div>

          {/* Mental wellness metrics */}
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >

            <MetricCard
              label="Mental Wellness"
              value={report.mentalHealthLevel}
              delay={0.7}
            />

            <MetricCard
              label="Confidence"
              value={report.confidenceLevel}
              delay={0.8}
            />

            <MetricCard
              label="Stress Resilience"
              value={report.stressResilience}
              delay={0.9}
            />

            <MetricCard
              label="Emotional Intelligence"
              value={report.emotionalIntelligence}
              delay={1.0}
            />

          </motion.div>

          {/* Big Five */}
          <motion.div
            className="mb-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
          >

            <h2 className="text-2xl font-display text-foreground mb-6 text-center">
              The Five Elements of Your Personality
            </h2>

            <div className="space-y-6">

              {report.traits.map((trait, index) => (
                <TraitCard
                  key={trait.trait}
                  trait={trait}
                  index={index}
                />
              ))}

            </div>
          </motion.div>

          {/* AI Companion Insights */}
          {chatHistory.some(
            (message) => message.role === 'user'
          ) && (
              <motion.div
                className="glass-panel p-6 rounded-xl mb-12"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4 }}
              >

                <h2 className="text-2xl font-display text-primary mb-4">
                  ✨ AI Companion Analysis
                </h2>

                <p className="text-sm text-muted-foreground mb-4">
                  Your personality analysis also considers patterns
                  from your conversations with the PsyQuest AI Companion.
                </p>

                <div className="text-sm text-muted-foreground font-body">

                  {mlScores ? (
                    <p>
                      Your conversation patterns were successfully
                      analyzed using the PsyQuest ML personality model.
                    </p>
                  ) : (
                    <p>
                      Conversation analysis was unavailable, so the
                      report uses your game responses instead.
                    </p>
                  )}

                </div>

              </motion.div>
            )}

          {/* Strengths and Growth */}
          <div className="grid md:grid-cols-2 gap-8 mb-12">

            <motion.div
              className="glass-panel p-6 rounded-xl"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.5 }}
            >

              <h3 className="text-xl font-display text-primary mb-4 flex items-center gap-2">
                ✨ Your Strengths
              </h3>

              <ul className="space-y-3">

                {report.strengths.map(
                  (strength, i) => (
                    <li
                      key={i}
                      className="text-muted-foreground font-body flex items-start gap-2"
                    >
                      <span className="text-primary mt-1">
                        •
                      </span>

                      {strength}
                    </li>
                  )
                )}

              </ul>

            </motion.div>

            <motion.div
              className="glass-panel p-6 rounded-xl"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.6 }}
            >

              <h3 className="text-xl font-display text-accent mb-4 flex items-center gap-2">
                🌱 Areas for Growth
              </h3>

              <ul className="space-y-3">

                {report.growthAreas.map(
                  (area, i) => (
                    <li
                      key={i}
                      className="text-muted-foreground font-body flex items-start gap-2"
                    >
                      <span className="text-accent mt-1">
                        •
                      </span>

                      {area}
                    </li>
                  )
                )}

              </ul>

            </motion.div>

          </div>

          {/* Health recommendations */}
          <HealthRecommendationPanel
            report={report}
          />

          {/* Play again */}
          <motion.div
            className="text-center mt-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 4.0 }}
          >

            <button
              onClick={() => {
                savedRef.current = false;
                mlRequestedRef.current = false;

                setMlScores(null);
                setMlLoading(false);
                setFinalReport(null);

                resetGame();
              }}
              className="px-12 py-4 text-xl font-display bg-primary text-primary-foreground 
                         rounded-lg hover:bg-primary/90 transition-all duration-300 
                         shadow-lg hover:shadow-primary/30 hover:scale-105"
            >
              Journey Again
            </button>

            <p className="mt-4 text-sm text-muted-foreground">
              The forest awaits those who seek deeper understanding...
            </p>

          </motion.div>

        </motion.div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  delay,
}: {
  label: string;
  value: number;
  delay: number;
}) {
  const getColor = (v: number) => {
    if (v >= 70) return 'text-green-400';
    if (v >= 50) return 'text-primary';
    if (v >= 30) return 'text-yellow-400';
    return 'text-orange-400';
  };

  return (
    <motion.div
      className="glass-panel p-4 rounded-xl text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >

      <div
        className={`text-3xl font-display mb-2 ${getColor(
          value
        )}`}
      >
        {value}%
      </div>

      <div className="text-sm text-muted-foreground font-body">
        {label}
      </div>

    </motion.div>
  );
}

function TraitCard({
  trait,
  index,
}: {
  trait: TraitScore;
  index: number;
}) {
  const element = traitElements[trait.trait];
  const styles = elementStyles[element];

  const icons: Record<string, string> = {
    Openness: '💧',
    Extraversion: '🔥',
    Agreeableness: '💨',
    Neuroticism: '🌍',
    Conscientiousness: '✨',
  };

  const displayName =
    trait.trait === 'Neuroticism'
      ? 'Emotional Stability'
      : trait.trait;

  return (
    <motion.div
      className={`${styles.bg} ${styles.border} border rounded-xl p-6`}
      initial={{
        opacity: 0,
        x: index % 2 === 0 ? -30 : 30,
      }}
      animate={{
        opacity: 1,
        x: 0,
      }}
      transition={{
        delay: 1.2 + index * 0.1,
      }}
    >

      <div className="flex items-start gap-4">

        <div className="text-4xl">
          {icons[trait.trait]}
        </div>

        <div className="flex-1">

          <div className="flex items-center justify-between mb-2">

            <h4
              className={`text-xl font-display ${styles.text}`}
            >
              {displayName}
            </h4>

            <span
              className={`text-lg font-display ${styles.text}`}
            >
              {trait.score}%
            </span>

          </div>

          <div className="h-2 bg-muted rounded-full mb-3 overflow-hidden">

            <motion.div
              className={`h-full ${styles.bg.replace(
                '/10',
                ''
              )}`}
              style={{
                backgroundColor: `hsl(var(--${element}))`,
              }}
              initial={{ width: 0 }}
              animate={{
                width: `${trait.score}%`,
              }}
              transition={{
                delay: 1.4 + index * 0.1,
                duration: 0.8,
              }}
            />

          </div>

          <div className="flex items-center gap-2 mb-2">

            <span
              className={`text-sm font-display ${styles.text}`}
            >
              {trait.level}
            </span>

          </div>

          <p className="text-sm text-muted-foreground font-body leading-relaxed">
            {trait.description}
          </p>

        </div>

      </div>

    </motion.div>
  );
}