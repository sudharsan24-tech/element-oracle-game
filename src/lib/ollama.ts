const OLLAMA_URL = "http://localhost:11434/api/chat";

export interface PsyQuestGameContext {
  gamePhase?: string;
  currentElement?: string;
  currentStatueIndex?: number;
  totalStatues?: number;
  completedStatues?: string[];
  playerProgress?: string;
  currentQuestionIndex?: number;
  totalQuestionsPerStatue?: number;
  currentQuestionText?: string;
  playerName?: string;
  clueText?: string;
  nearStones?: boolean;
  animalsMigrating?: boolean;
  [key: string]: any;
}

export function formatGameContext(
  context?: PsyQuestGameContext | Record<string, any> | string
): string {
  if (!context) {
    return "No active game context available.";
  }

  if (typeof context === "string") {
    return context.trim() || "No active game context available.";
  }

  const lines: string[] = [];

  if (context.playerName) {
    lines.push(`- Player Name: ${context.playerName}`);
  }

  if (context.gamePhase) {
    lines.push(`- Current Game Phase: ${context.gamePhase}`);
  }

  if (context.currentElement) {
    const statueNum =
      typeof context.currentStatueIndex === "number"
        ? ` (${context.currentStatueIndex + 1} of ${context.totalStatues ?? 5})`
        : "";
    lines.push(
      `- Current Elemental Realm / Statue: ${context.currentElement.toUpperCase()}${statueNum}`
    );
  }

  if (context.playerProgress) {
    lines.push(`- Player Progress: ${context.playerProgress}`);
  } else if (context.completedStatues && Array.isArray(context.completedStatues)) {
    lines.push(
      `- Harmonized Statues: ${
        context.completedStatues.length > 0
          ? context.completedStatues.join(", ")
          : "None yet"
      }`
    );
  }

  if (
    context.gamePhase === "questions" &&
    typeof context.currentQuestionIndex === "number"
  ) {
    lines.push(
      `- Current Question: ${context.currentQuestionIndex + 1} of ${
        context.totalQuestionsPerStatue ?? 5
      }`
    );
    if (context.currentQuestionText) {
      lines.push(`- Question Prompt: "${context.currentQuestionText}"`);
    }
  }

  if (context.clueText) {
    lines.push(`- Current Clue / Riddle: "${context.clueText}"`);
  }

  if (context.nearStones) {
    lines.push(
      `- Near Ancient Stones: Yes (player can strike or rub stones to ignite the Fire realm)`
    );
  }

  if (context.animalsMigrating) {
    lines.push(`- Environmental Event: Forest animals are migrating southward`);
  }

  // Include any extra safe context properties
  const standardKeys = new Set([
    "playerName",
    "gamePhase",
    "currentElement",
    "currentStatueIndex",
    "totalStatues",
    "playerProgress",
    "completedStatues",
    "currentQuestionIndex",
    "totalQuestionsPerStatue",
    "currentQuestionText",
    "clueText",
    "nearStones",
    "animalsMigrating",
  ]);

  for (const [key, val] of Object.entries(context)) {
    if (!standardKeys.has(key) && val !== undefined && val !== null && val !== "") {
      const formattedKey = key
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (s) => s.toUpperCase());
      const formattedVal =
        typeof val === "object" ? JSON.stringify(val) : String(val);
      lines.push(`- ${formattedKey}: ${formattedVal}`);
    }
  }

  return lines.length > 0
    ? lines.join("\n")
    : "No active game context available.";
}

export async function askOllama(
  message: string,
  context?: PsyQuestGameContext | Record<string, any>
): Promise<string> {
  const formattedContext = formatGameContext(context);

  const systemPrompt = `You are the PsyQuest AI Companion.
You are inside the PsyQuest game.
Use the supplied game context to answer naturally.
Explain game mechanics and guide the player when appropriate.
NEVER invent or create a fictional location. The CURRENT GAME CONTEXT is the authoritative source for the player's location, phase, element, progress, and events. If the context does not contain a specific location, say that the exact location is unavailable.
Be concise, friendly and immersive.
Do not diagnose mental-health conditions or claim to be a medical professional.

CURRENT GAME CONTEXT:
${formattedContext}`;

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
          content: systemPrompt,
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