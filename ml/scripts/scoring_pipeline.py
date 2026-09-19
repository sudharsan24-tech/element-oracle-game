import json
import math
from pathlib import Path
from typing import Dict, List, Any, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
NORMS_FILE = BASE_DIR / "dataset" / "ipip_norms.json"

# Standard IPIP population norms fallback if json file isn't loaded
DEFAULT_NORMS = {
    "openness": {"mean": 73.47, "std": 15.46},
    "conscientiousness": {"mean": 58.56, "std": 18.48},
    "extraversion": {"mean": 47.85, "std": 22.78},
    "agreeableness": {"mean": 68.97, "std": 18.41},
    "neuroticism": {"mean": 52.03, "std": 21.52},
    "emotional_stability": {"mean": 47.97, "std": 21.52}
}

TRAIT_NAMES = ["openness", "conscientiousness", "extraversion", "agreeableness", "neuroticism"]

ELEMENT_MAP = {
    "water": "openness",
    "ether": "conscientiousness",
    "fire": "extraversion",
    "air": "agreeableness",
    "earth": "neuroticism",
}


def normal_cdf_percentile(score: float, mean: float, std: float) -> float:
    """Computes the percentile rank (0-100) using the normal distribution CDF."""
    if std <= 0:
        return 50.0
    z = (score - mean) / (std * math.sqrt(2.0))
    percentile = 0.5 * (1.0 + math.erf(z)) * 100.0
    return round(max(1.0, min(99.0, percentile)), 1)


def score_to_level(score: float) -> str:
    """Classifies a 0-100 score into standard psychometric tiers."""
    if score < 20:
        return "Very Low"
    elif score < 40:
        return "Low"
    elif score < 60:
        return "Moderate"
    elif score < 80:
        return "High"
    else:
        return "Very High"


class OCEANScorer:
    """
    Psychometric scoring engine for Big Five (OCEAN) traits.
    Converts question ratings (1-5) into normalized 0-100 scores,
    calculates population percentiles against the IPIP normative dataset,
    and derives behavioral and mental-wellbeing indicators.
    """

    def __init__(self, norms_path: Optional[Path] = None):
        self.norms = DEFAULT_NORMS.copy()
        path = norms_path or NORMS_FILE
        if path.exists():
            try:
                with open(path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if "traits" in data:
                        for k, v in data["traits"].items():
                            if k in self.norms and "mean" in v and "std" in v:
                                self.norms[k] = {"mean": v["mean"], "std": v["std"]}
            except Exception as e:
                print(f"Warning: could not load norms from {path}: {e}")

    def score_statue_answers(self, statue_progress: Dict[str, Any]) -> Dict[str, Any]:
        """
        Processes answers from PsyQuest's 5 elemental statues.
        statue_progress format:
        {
          "water": { "questionsAnswered": [{"questionId": "water_1", "value": 4}, ...] },
          "fire": { ... },
          "air": { ... },
          "earth": { ... },
          "ether": { ... }
        }
        """
        raw_scores: Dict[str, float] = {}

        for element, trait in ELEMENT_MAP.items():
            progress = statue_progress.get(element, {})
            answers = progress.get("questionsAnswered", [])
            
            if answers:
                values = [float(a.get("value", 3)) for a in answers if "value" in a]
                if values:
                    avg_val = sum(values) / len(values)
                    # Convert 1-5 scale to 0-100: ((avg - 1) / 4) * 100
                    score_0_100 = ((avg_val - 1.0) / 4.0) * 100.0
                else:
                    score_0_100 = 50.0
            else:
                score_0_100 = 50.0

            raw_scores[trait] = round(max(0.0, min(100.0, score_0_100)), 1)

        return self.build_full_profile(raw_scores)

    def build_full_profile(self, raw_scores: Dict[str, float]) -> Dict[str, Any]:
        """
        Builds full Big Five profile including percentiles, composites,
        and wellbeing indicators from normalized 0-100 raw trait scores.
        """
        openness = raw_scores.get("openness", 50.0)
        conscientiousness = raw_scores.get("conscientiousness", 50.0)
        extraversion = raw_scores.get("extraversion", 50.0)
        agreeableness = raw_scores.get("agreeableness", 50.0)
        neuroticism = raw_scores.get("neuroticism", 50.0)
        emotional_stability = round(100.0 - neuroticism, 1)

        # Calculate population percentiles
        percentiles = {}
        for trait in TRAIT_NAMES:
            norm = self.norms.get(trait, DEFAULT_NORMS[trait])
            percentiles[trait] = normal_cdf_percentile(raw_scores[trait], norm["mean"], norm["std"])

        # Trait details
        traits_breakdown = []
        element_rev = {v: k for k, v in ELEMENT_MAP.items()}
        for trait in TRAIT_NAMES:
            score = raw_scores[trait]
            traits_breakdown.append({
                "trait": trait.capitalize(),
                "key": trait,
                "element": element_rev.get(trait, ""),
                "score": score,
                "percentile": percentiles[trait],
                "level": score_to_level(score)
            })

        # Dominant traits (top 2 by score)
        sorted_traits = sorted(traits_breakdown, key=lambda x: x["score"], reverse=True)
        dominant_traits = [sorted_traits[0], sorted_traits[1]]

        # Composite wellbeing indicators
        stress_resilience = round(
            emotional_stability * 0.50 + conscientiousness * 0.30 + openness * 0.20, 1
        )
        confidence_level = round(
            extraversion * 0.45 + emotional_stability * 0.35 + conscientiousness * 0.20, 1
        )
        emotional_intelligence = round(
            agreeableness * 0.40 + openness * 0.30 + emotional_stability * 0.20 + extraversion * 0.10, 1
        )
        mental_health_index = round(
            emotional_stability * 0.35 + agreeableness * 0.25 + conscientiousness * 0.20 + extraversion * 0.10 + openness * 0.10, 1
        )

        # Professional support guidance
        if neuroticism >= 75.0 or stress_resilience <= 30.0 or emotional_stability <= 25.0:
            urgency = "High"
            prof_type = "Licensed Clinical Psychologist or Psychotherapist"
            reason = (
                "Your responses indicate elevated vulnerability to acute stress or emotional overwhelm. "
                "Consulting a mental health professional can provide personalized coping strategies and a safe space to decompress."
            )
        elif neuroticism >= 60.0 or stress_resilience <= 45.0:
            urgency = "Moderate"
            prof_type = "Wellbeing Counselor or Cognitive-Behavioral Specialist"
            reason = (
                "Periodic stress or worry may be placing a noticeable load on your energy reserves. "
                "Speaking with a counselor can help reinforce boundary-setting and emotional regulation techniques."
            )
        else:
            urgency = "Low"
            prof_type = "Personal Growth Coach or Mindset Mentor"
            reason = (
                "Your emotional stability and coping indicators are well-balanced. "
                "Engaging with a coach can help maximize goal attainment and leadership potential."
            )

        return {
            "ocean_scores": raw_scores,
            "emotional_stability": emotional_stability,
            "percentiles": percentiles,
            "traits": traits_breakdown,
            "dominant_traits": [t["trait"] for t in dominant_traits],
            "composites": {
                "mentalHealthLevel": round(mental_health_index),
                "confidenceLevel": round(confidence_level),
                "stressResilience": round(stress_resilience),
                "emotionalIntelligence": round(emotional_intelligence),
            },
            "professional_support": {
                "urgency": urgency,
                "support_type": prof_type,
                "reason": reason,
            },
            "disclaimer": (
                "This assessment is designed strictly for self-reflection and personal insight. "
                "It is not a diagnostic instrument and should not replace professional medical or psychiatric consultation."
            )
        }
