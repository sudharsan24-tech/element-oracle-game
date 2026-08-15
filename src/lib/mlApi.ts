import { ChatMessage } from '@/store/gameStore';

export interface ChatScores {
  openness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
  conscientiousness: number;
}

export async function analyzeChatWithML(
  chatHistory: ChatMessage[]
): Promise<ChatScores | null> {
  try {
    const response = await fetch('http://127.0.0.1:5000/analyze-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ chatHistory }),
    });

    if (!response.ok) {
      throw new Error('ML API request failed');
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Chat analysis failed');
    }

    return data.scores;
  } catch (error) {
    console.error('ML chat analysis error:', error);
    return null;
  }
}