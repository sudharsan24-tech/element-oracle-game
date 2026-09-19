import json
import requests

OLLAMA_URL = "http://localhost:11434/api/chat"


def extract_chat_features(chat_messages):
    user_messages = [
        m["content"]
        for m in chat_messages
        if m.get("role") == "user" and m.get("content", "").strip()
    ]

    if not user_messages:
        return {
            "openness": 50.0,
            "extraversion": 50.0,
            "agreeableness": 50.0,
            "neuroticism": 50.0,
            "conscientiousness": 50.0,
        }

    conversation = "\n".join(user_messages)

    prompt = f"""
Analyze ONLY the user's messages for broad Big Five personality tendencies.

Important:
- Do not diagnose mental health conditions.
- Do not make medical or clinical claims.
- Do not assume traits without evidence.
- If there is insufficient evidence for a trait, use 50.
- Scores must be between 0 and 100.
- 0 = very low
- 50 = neutral/insufficient evidence
- 100 = very high

Evaluate each trait independently.

Return ONLY valid JSON with exactly these five keys:

{{
  "openness": 50,
  "extraversion": 50,
  "agreeableness": 50,
  "neuroticism": 50,
  "conscientiousness": 50
}}

User messages:
{conversation}
"""

    response = requests.post(
        OLLAMA_URL,
        json={
            "model": "qwen3:8b",
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a careful Big Five personality feature "
                        "extraction system. Return only valid JSON."
                    ),
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            "stream": False,
        },
        timeout=120,
    )

    response.raise_for_status()

    content = response.json()["message"]["content"].strip()

    # Remove markdown fences if Qwen adds them
    if "```json" in content:
        content = content.replace("```json", "")
    if "```" in content:
        content = content.replace("```", "")

    content = content.strip()

    # Extract JSON if the model added surrounding text
    start = content.find("{")
    end = content.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("AI did not return valid JSON.")

    content = content[start:end + 1]

    features = json.loads(content)

    required_traits = [
        "openness",
        "extraversion",
        "agreeableness",
        "neuroticism",
        "conscientiousness",
    ]

    result = {}

    for trait in required_traits:
        try:
            value = float(features.get(trait, 50))
        except (TypeError, ValueError):
            value = 50.0

        result[trait] = max(0.0, min(100.0, value))

    return result


if __name__ == "__main__":

    test_messages = [
        {
            "role": "user",
            "content": (
                "I enjoy exploring new ideas and creative projects. "
                "I also like helping my friends when they have problems."
            ),
        },
        {
            "role": "user",
            "content": (
                "I like making plans before starting important tasks "
                "and I enjoy meeting new people."
            ),
        },
    ]

    result = extract_chat_features(test_messages)

    print("\nChat personality features:")
    print("-------------------------")

    for trait, score in result.items():
        print(f"{trait}: {score:.2f}")