from typing import Dict


TRAITS = [
    "openness",
    "extraversion",
    "agreeableness",
    "neuroticism",
    "conscientiousness",
]


def calculate_hybrid_score(
    questionnaire_scores: Dict[str, float],
    chat_scores: Dict[str, float],
    questionnaire_weight: float = 0.70,
    chat_weight: float = 0.30,
) -> Dict[str, float]:
    """
    Combines PsyQuest questionnaire scores with
    AI-derived chat scores.

    Questionnaire = 70%
    Chat analysis = 30%
    """

    if abs((questionnaire_weight + chat_weight) - 1.0) > 0.001:
        raise ValueError("Weights must add up to 1.0")

    final_scores = {}

    for trait in TRAITS:
        questionnaire = float(questionnaire_scores.get(trait, 50))
        chat = float(chat_scores.get(trait, 50))

        final_score = (
            questionnaire * questionnaire_weight
            + chat * chat_weight
        )

        final_scores[trait] = round(
            max(0.0, min(100.0, final_score)),
            2
        )

    return final_scores


if __name__ == "__main__":

    # Example test
    questionnaire = {
        "openness": 60,
        "extraversion": 50,
        "agreeableness": 70,
        "neuroticism": 40,
        "conscientiousness": 80,
    }

    chat = {
        "openness": 70,
        "extraversion": 70,
        "agreeableness": 60,
        "neuroticism": 50,
        "conscientiousness": 80,
    }

    result = calculate_hybrid_score(
        questionnaire,
        chat
    )

    print("\nHybrid OCEAN Scores")
    print("-------------------")

    for trait, score in result.items():
        print(f"{trait}: {score}")