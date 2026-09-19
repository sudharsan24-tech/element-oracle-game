import { useState, useRef, useEffect } from "react";
import { askOllama, PsyQuestGameContext } from "@/lib/ollama";
import { useGameStore, ElementType } from "@/store/gameStore";
import { questions } from "@/data/questions";

const ELEMENT_ICONS: Record<ElementType, string> = {
  water: "🌊",
  fire: "🔥",
  air: "💨",
  earth: "🌍",
  ether: "✨",
};

export default function PsyQuestChatbot() {
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    gamePhase,
    currentStatueIndex,
    statueOrder,
    statueProgress,
    currentQuestionIndex,
    playerInfo,
    showClue,
    clueText,
    nearStones,
    animalsMigrating,
    addChatMessage,
  } = useGameStore();

  const currentElement = statueOrder[currentStatueIndex] || "water";

  const completedStatues = statueOrder.filter(
    (elem) => statueProgress[elem]?.completed
  );

  const completedCount = completedStatues.length;
  const totalStatues = statueOrder.length;
  const progressPercent =
    totalStatues > 0
      ? Math.round((completedCount / totalStatues) * 100)
      : 0;

  const currentQuestionsForElement = questions[currentElement];

  const currentQuestionText =
    gamePhase === "questions" && currentQuestionsForElement
      ? currentQuestionsForElement[currentQuestionIndex]?.text
      : undefined;

  // Build a complete snapshot of the player's CURRENT game state.
  const gameContext: PsyQuestGameContext = {
    playerName: playerInfo?.name || "Traveler",

    gamePhase,

    currentElement,

    currentStatueIndex,
    totalStatues,

    completedStatues,

    playerProgress: `${completedCount} of ${totalStatues} statues harmonized (${progressPercent}%)`,

    currentQuestionIndex:
      gamePhase === "questions" ? currentQuestionIndex : undefined,

    totalQuestionsPerStatue: 5,

    currentQuestionText,

    clueText: showClue && clueText ? clueText : undefined,

    nearStones,

    animalsMigrating,

    // Extra explicit information for the AI.
    completedStatueDetails: completedStatues.map(
      (element) => `${element} statue completed`
    ),

    currentStatueStatus:
      statueProgress[currentElement]?.completed
        ? "Completed"
        : statueProgress[currentElement]?.found
          ? "Found but not completed"
          : "Not yet found",

    answeredQuestions:
      statueProgress[currentElement]?.questionsAnswered?.length || 0,
  };

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [messages, loading, isMinimized]);

  const sendMessage = async (overrideMessage?: string) => {
    const userMessage = (overrideMessage ?? input).trim();

    if (!userMessage || loading) return;

    if (!overrideMessage) {
      setInput("");
    }

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    addChatMessage("user", userMessage);

    setLoading(true);

    try {
      /*
       * IMPORTANT:
       * Send the CURRENT gameContext to Ollama.
       *
       * The extra instruction forces the model to inspect the
       * supplied game state before answering.
       */
      const contextAwareMessage = `
First inspect the CURRENT GAME CONTEXT supplied to you.

Use the actual game state to answer the player's question.

Do NOT ask the player to describe their location if the game context already tells you.

Do NOT invent game state.

Player's question:
${userMessage}
      `.trim();

      const reply = await askOllama(
        contextAwareMessage,
        gameContext
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply,
        },
      ]);

      addChatMessage("assistant", reply);
    } catch (error) {
      console.error("PsyQuest AI error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I can't connect to my AI core right now. Please make sure Ollama is running with model 'qwen3:8b' (`ollama run qwen3:8b`).",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getContextSuggestions = () => {
    switch (gamePhase) {
      case "exploring":
      case "exploring_underwater":
      case "exploring_madurai":
        return [
          `Where am I right now?`,
          `Where is the ${currentElement} statue?`,
          `Tell me about the ${currentElement} trial`,
        ];

      case "statue":
        return [
          `What does the ${currentElement} statue represent?`,
          "How do I begin the trial?",
          "What should I do right now?",
        ];

      case "questions":
        return [
          "Explain this question to me",
          `How does ${currentElement} connect to personality?`,
          "How many questions have I answered?",
        ];

      case "stone_rubbing":
        return [
          "How do I light the fire with these stones?",
          "What will happen after the fire starts?",
        ];

      case "clue-reveal":
        return [
          "What does this clue mean?",
          "Where should I journey next?",
        ];

      case "report":
        return [
          "Explain my journey",
          "What did PsyQuest learn about me?",
        ];

      default:
        return [
          "What should I do right now?",
          "What is PsyQuest about?",
        ];
    }
  };

  const suggestions = getContextSuggestions();
  const elementIcon = ELEMENT_ICONS[currentElement] || "✨";

  if (isMinimized) {
    return (
      <button
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-slate-950/90 border border-purple-500/40 px-4 py-3 text-white shadow-2xl backdrop-blur-md hover:border-purple-400 hover:scale-105 transition-all cursor-pointer"
        title="Open PsyQuest AI Companion"
      >
        <span className="text-base animate-pulse">✨</span>

        <span className="font-semibold text-sm">
          PsyQuest AI
        </span>

        <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1 capitalize">
          <span>{elementIcon}</span>
          <span>{currentElement}</span>
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-84 sm:w-96 rounded-2xl bg-slate-950/90 border border-purple-500/30 p-4 text-white shadow-2xl backdrop-blur-md flex flex-col font-sans transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-lg">✨</span>

          <div>
            <h2 className="text-sm font-bold tracking-wide text-purple-200">
              PsyQuest AI
            </h2>

            <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />

              <span className="capitalize">
                {elementIcon} {currentElement} Realm
              </span>

              <span>•</span>

              <span className="capitalize">
                {gamePhase.replace(/_/g, " ")}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsMinimized(true)}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
          title="Minimize Chat"
          aria-label="Minimize"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M18 12H6"
            />
          </svg>
        </button>
      </div>

      {/* Live Game State Indicator */}
      <div className="mb-2 rounded-lg bg-purple-950/30 border border-purple-500/10 px-2.5 py-2 text-[10px] text-gray-400">
        <div className="flex justify-between">
          <span>
            {elementIcon} {currentElement} realm
          </span>

          <span>
            {completedCount}/{totalStatues} statues
          </span>
        </div>

        {gamePhase === "questions" && (
          <div className="mt-1 text-purple-300">
            Question {currentQuestionIndex + 1}/5
          </div>
        )}
      </div>

      {/* Message List */}
      <div className="h-64 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-purple-900 scrollbar-track-transparent">
        {messages.length === 0 && (
          <div className="py-4 text-center">
            <p className="text-xs text-gray-300">
              Greetings,{" "}
              <span className="text-purple-300 font-medium">
                {playerInfo?.name || "Traveler"}
              </span>
              ! I am aware of your current journey through the{" "}
              <span className="text-cyan-300 font-medium capitalize">
                {currentElement}
              </span>{" "}
              realm.
            </p>

            <p className="mt-2 text-[11px] text-gray-500">
              Ask me what to do, where to go, or about your current
              trial.
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`rounded-xl px-3 py-2 text-xs sm:text-sm leading-relaxed ${message.role === "user"
                ? "ml-6 bg-purple-600/90 text-white rounded-br-none shadow-sm"
                : "mr-6 bg-slate-800/90 border border-white/5 text-gray-100 rounded-bl-none shadow-sm"
              }`}
          >
            {message.content}
          </div>
        ))}

        {loading && (
          <div className="mr-6 flex items-center gap-2 rounded-xl bg-slate-800/90 border border-white/5 p-3 text-xs text-gray-300">
            <span className="inline-block w-2 h-2 rounded-full bg-purple-400 animate-ping" />

            <span>
              Reading your journey...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestions */}
      {messages.length < 5 && (
        <div className="pt-2 pb-1 flex flex-wrap gap-1.5">
          {suggestions.map((chip, idx) => (
            <button
              key={idx}
              disabled={loading}
              onClick={() => sendMessage(chip)}
              className="text-[11px] rounded-full bg-purple-950/60 border border-purple-500/30 px-2.5 py-1 text-purple-200 hover:bg-purple-900/60 hover:border-purple-400 hover:text-white transition-all text-left disabled:opacity-50"
            >
              💬 {chip}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2 pt-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Talk to your companion..."
          className="min-w-0 flex-1 rounded-xl bg-white/10 border border-white/10 px-3 py-2 text-xs sm:text-sm text-white placeholder-gray-400 outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50 transition-all"
        />

        <button
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow hover:opacity-95 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
        >
          Send
        </button>
      </div>
    </div>
  );
}