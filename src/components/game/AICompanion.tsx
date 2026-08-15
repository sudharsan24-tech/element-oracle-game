import { useState } from 'react';
import { askOllama } from '@/lib/ollama';
import { useGameStore } from '@/store/gameStore';

export function AICompanion() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);

  const addChatMessage = useGameStore((state) => state.addChatMessage);

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setLoading(true);

    // Store user's message
    addChatMessage('user', userMessage);

    try {
      const response = await askOllama(userMessage);

      setReply(response);

      // Store AI response
      addChatMessage('assistant', response);

      setMessage('');
    } catch (error) {
      const errorMessage =
        'AI Companion is unavailable. Make sure Ollama is running.';

      setReply(errorMessage);
      addChatMessage('assistant', errorMessage);

      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating AI button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full
                     bg-primary text-primary-foreground shadow-lg
                     flex items-center justify-center text-2xl
                     hover:scale-110 transition-transform"
          title="Open PsyQuest AI Companion"
        >
          ✨
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-80 rounded-xl
                        glass-panel shadow-2xl p-4">

          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg">
              ✨ PsyQuest Companion
            </h2>

            <button
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-foreground text-lg"
            >
              ✕
            </button>
          </div>

          <div className="h-32 overflow-y-auto mb-3 text-sm text-muted-foreground">
            {reply || 'I am your PsyQuest companion. Ask me anything!'}
          </div>

          <div className="flex gap-2">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder="Ask me..."
              className="flex-1 rounded-lg px-3 py-2 bg-background
                         border border-border text-sm"
            />

            <button
              onClick={sendMessage}
              disabled={loading}
              className="px-3 py-2 rounded-lg bg-primary
                         text-primary-foreground"
            >
              {loading ? '...' : 'Send'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}