const OLLAMA_URL = "http://localhost:11434/api/chat";

export async function askOllama(message: string) {
  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "qwen3:8b",
      messages: [
        {
          role: "system",
          content:
            "You are the PsyQuest AI Companion. You are friendly, supportive, concise, and conversational. Help players understand the PsyQuest game and their experience. Do not diagnose mental health conditions or present yourself as a medical professional.",
        },
        {
          role: "user",
          content: message,
        },
      ],
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status}`);
  }

  const data = await response.json();

  return data.message.content;
}