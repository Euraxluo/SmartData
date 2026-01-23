import { Message, PlanningStep, SubscriptionConfig, Insight } from '../types';

export interface Skill {
  id: string;
  name: string;
  description: string;
  steps: any[];
  created_at: string;
}

export interface EunomiaCheckResponse {
  policy: string;
  status: 'pass' | 'fail';
  details: string;
}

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

  async getSubscriptions(): Promise<SubscriptionConfig[]> {
    try {
      const response = await fetch(`${this.baseUrl}/subscriptions`);
      const json = await response.json();
      if (json.status === 'success') {
        return json.data;
      }
      return [];
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      return [];
    }
  }

  async saveSubscription(subscription: Omit<SubscriptionConfig, 'id'>): Promise<SubscriptionConfig | null> {
    try {
      const response = await fetch(`${this.baseUrl}/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      });
      const json = await response.json();
      if (json.status === 'success') {
        return json.data;
      }
      return null;
    } catch (error) {
      console.error("Error saving subscription:", error);
      return null;
    }
  }

  async deleteSubscription(id: string): Promise<boolean> {
     try {
      const response = await fetch(`${this.baseUrl}/subscriptions/${id}`, {
        method: 'DELETE',
      });
      const json = await response.json();
      return json.status === 'success';
    } catch (error) {
      console.error("Error deleting subscription:", error);
      return false;
    }
  }

  // --- New Methods ---

  async getInsights(): Promise<Insight[]> {
    try {
      const response = await fetch(`${this.baseUrl}/insights`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error("Error fetching insights:", error);
      return [];
    }
  }

  async getSkills(): Promise<Skill[]> {
    try {
      const response = await fetch(`${this.baseUrl}/skills`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error("Error fetching skills:", error);
      return [];
    }
  }

  async createSkill(name: string, description: string): Promise<Skill | null> {
    try {
        const response = await fetch(`${this.baseUrl}/skills`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ name, description, steps: [] }) // Start with empty steps
        });
        if (response.ok) {
            return await response.json();
        }
        return null;
    } catch (error) {
        console.error("Error creating skill:", error);
        return null;
    }
  }

  async deleteSkill(id: string): Promise<boolean> {
      try {
          const response = await fetch(`${this.baseUrl}/skills/${id}`, { method: 'DELETE' });
          return response.ok;
      } catch (error) {
          console.error("Error deleting skill:", error);
          return false;
      }
  }
}

export const backendService = new BackendService();
