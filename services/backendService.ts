import { Message, PlanningStep } from '../types';

export class BackendService {
  private baseUrl = '/api'; // Vite proxy will handle this

  async sendMessageStream(
    userMessage: string,
    onChunk: (text: string, plan?: PlanningStep[]) => void
  ): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.body) {
        throw new Error('ReadableStream not yet supported in this browser.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        // The backend sends lines of JSON.
        const lines = buffer.split('\n');

        // Keep the last part in buffer if it's incomplete
        // If the last character was \n, the last line will be empty string, which is fine
        buffer = lines.pop() || '';

        for (const line of lines) {
            if (!line.trim()) continue;
            try {
                const data = JSON.parse(line);
                if (data.type === 'text') {
                    fullText += data.content;
                    onChunk(fullText);
                } else if (data.type === 'status') {
                    // Could handle tool execution status updates here
                    // For now, maybe append to text or separate status
                    // onChunk(fullText + `\n*[System: ${data.content}]*\n`);
                } else if (data.type === 'plan') {
                    // Handle plan updates
                    onChunk(fullText, data.plan);
                }
            } catch (e) {
                // Determine if it is just a plain text chunk (fallback)
                // or partial json.
                console.warn("Error parsing chunk", e, line);
            }
        }
      }
    } catch (error) {
      console.error("Backend API Error:", error);
      onChunk("Error connecting to backend agent.");
    }
  }

  async sendFeedback(messageId: string, feedbackType: 'like' | 'dislike' | null, comment: string | null): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message_id: messageId,
          feedback_type: feedbackType,
          comment: comment
        }),
      });
    } catch (error) {
      console.error("Error sending feedback:", error);
    }
  }
}

export const backendService = new BackendService();
