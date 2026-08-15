import json
import requests

OLLAMA_URL = "http://localhost:11434/api/chat"

FEATURES = [
    "curiosity",
    "creativity",
    "social_interaction",
    "empathy",
    "cooperation",
    "organization",
    "goal_orientation",
    "emotional_reactivity",
]


def extract_chat_features(chat_messages):

    user_messages = [
        m["content"]
        for m in chat_messages
        if m.get("role") == "user" and m.get("content", "").strip()
    ]

    if not user_messages:
        return {feature: 50.0 for feature in FEATURES}

    conversation = "\n".join(user_messages)

    prompt = f"""
Analyze the user's messages for observable behavioral/personality signals.

Do NOT diagnose mental illness.
Do NOT make medical claims.
Do NOT invent information.
Use 50 when there is insufficient evidence.

Score every feature from 0 to 100.

Features:
- curiosity: interest in learning, exploring or asking questions
- creativity: imagination, novel ideas or creative thinking
- social_interaction: interest in social interaction and communication
- empathy: consideration of other people's feelings
- cooperation: willingness to collaborate and help
- organization: planning, structure and order
- goal_orientation: persistence and focus toward goals
- emotional_reactivity: expressed intensity or sensitivity of emotions

Return ONLY JSON with exactly these keys:

{{
  "curiosity": 50,
  "creativity": 50,
  "social_interaction": 50,
  "empathy": 50,
  "cooperation": 50,
  "organization": 50,
  "goal_orientation": 50,
  "emotional_reactivity": 50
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
                    "content": "You extract structured behavioral features. Return only JSON.",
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

    content = response.json()["message"]["content"]

    start = content.find("{")
    end = content.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("Invalid AI response.")

    data = json.loads(content[start:end + 1])

    result = {}

    for feature in FEATURES:
        try:
            value = float(data.get(feature, 50))
        except (TypeError, ValueError):
            value = 50.0

        result[feature] = max(0.0, min(100.0, value))

    return result


if __name__ == "__main__":

    test_messages = [
        {
            "role": "user",
            "content": (
                "I love exploring new technologies and building creative projects. "
                "I enjoy helping my friends and usually plan my work carefully."
            ),
        },
        {
            "role": "user",
            "content": (
                "I want to finish my project tonight and learn something new "
                "while doing it."
            ),
        },
    ]

    result = extract_chat_features(test_messages)

    print("\nChat behavioral features:")
    print("------------------------")

    for feature, score in result.items():
        print(f"{feature}: {score:.2f}")