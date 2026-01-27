import { Message, PlanningStep, SubscriptionConfig, Insight, TableInfo } from '../types';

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

export interface CheckRequest {
    principal: {
        type: 'principal';
        uri?: string;
        attributes: Record<string, any>;
    };
    resource: {
        type: 'resource';
        uri?: string;
        attributes: Record<string, any>;
    };
    action: string;
}

export interface CheckResponse {
    allowed: boolean;
    reason?: string;
}

export interface Policy {
  name: string;
  description?: string;
  rules: any[];
  default_effect: string;
}

export interface FeedbackRecord {
  id: string;
  message_id: string;
  feedback_type: 'like' | 'dislike' | null;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface Attribute {
  key: string;
  value: any;
}

export interface Entity {
  uri: string;
  type: 'principal' | 'resource';
  attributes: Attribute[];
  registered_at?: string;
}

export class BackendService {
  private baseUrl = '/api'; // Vite proxy will handle this

  setBaseUrl(url: string) {
    // Remove trailing slash if present
    this.baseUrl = url.replace(/\/$/, '');
  }

  async sendMessageStream(
    messages: Message[],
    onChunk: (text: string, plan?: PlanningStep[]) => void
  ): Promise<void> {
    try {
      // Map frontend messages to backend/OpenAI format
      const apiMessages = messages.map(m => ({
          role: m.role === 'model' ? 'assistant' : m.role,
          content: m.content || ''
      }));

      const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: "default",
            messages: apiMessages,
            stream: true
        }),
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

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine || !trimmedLine.startsWith('data: ')) continue;

            const dataStr = trimmedLine.replace('data: ', '');
            if (dataStr === '[DONE]') break;

            try {
                const data = JSON.parse(dataStr);
                const delta = data.choices[0]?.delta?.content || '';
                if (delta) {
                    fullText += delta;
                    onChunk(fullText);
                }
            } catch (e) {
                console.warn("Error parsing SSE chunk", e, line);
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

  async getFeedbackList(): Promise<FeedbackRecord[]> {
      try {
          const response = await fetch(`${this.baseUrl}/feedback`);
          const json = await response.json();
          if (json.status === 'success') {
              return json.data;
          }
          return [];
      } catch (error) {
          console.error("Error fetching feedback list:", error);
          return [];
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

  async updateSkill(id: string, name: string, description: string, steps: PlanningStep[]): Promise<boolean> {
    try {
        const response = await fetch(`${this.baseUrl}/skills/${id}`, {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ name, description, steps })
        });
        return response.ok;
    } catch (error) {
        console.error("Error updating skill:", error);
        return false;
    }
  }

  async runComplianceCheck(): Promise<EunomiaCheckResponse[]> {
      try {
          // Example scenarios for compliance check
          const requests = [
              {
                  principal: { type: 'principal', uri: 'user:admin', attributes: { role: 'admin' } },
                  resource: { type: 'resource', uri: 'system:config', attributes: { classification: 'confidential' } },
                  action: 'update'
              },
              {
                  principal: { type: 'principal', uri: 'user:guest', attributes: { role: 'guest' } },
                  resource: { type: 'resource', uri: 'data:user_records', attributes: { classification: 'pii' } },
                  action: 'read'
              },
              {
                  principal: { type: 'principal', uri: 'user:analyst', attributes: { role: 'analyst' } },
                  resource: { type: 'resource', uri: 'data:sales_report', attributes: { classification: 'internal' } },
                  action: 'read'
              }
          ];

          const response = await fetch(`${this.baseUrl}/eunomia/check/bulk`, {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify(requests)
          });

          if (!response.ok) {
               console.error("Compliance check failed", response.statusText);
               return [];
          }

          const results = await response.json();
          // Map results back to scenarios for display
          return results.map((res: any, idx: number) => ({
              policy: `Scenario ${idx + 1}: ${requests[idx].principal.uri} -> ${requests[idx].action} -> ${requests[idx].resource.uri}`,
              status: res.allowed ? 'pass' : 'fail',
              details: res.reason || (res.allowed ? "Allowed by policy" : "Denied by policy")
          }));

      } catch (error) {
          console.error("Error running compliance check:", error);
          return [];
      }
  }

  async runSingleComplianceCheck(request: CheckRequest): Promise<CheckResponse | null> {
    try {
      const response = await fetch(`${this.baseUrl}/eunomia/check`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(request)
      });
      if (response.ok) {
          return await response.json();
      }
      return null;
    } catch (error) {
      console.error("Error running single compliance check:", error);
      return null;
    }
  }

  // --- Policy Management ---

  async getPolicies(): Promise<Policy[]> {
      try {
          const response = await fetch(`${this.baseUrl}/eunomia/admin/policies`);
          if (response.ok) {
              return await response.json();
          }
          return [];
      } catch (error) {
          console.error("Error fetching policies:", error);
          return [];
      }
  }

  async deletePolicy(name: string): Promise<boolean> {
      try {
          const response = await fetch(`${this.baseUrl}/eunomia/admin/policies/${name}`, {
              method: 'DELETE'
          });
          return response.ok;
      } catch (error) {
          console.error("Error deleting policy:", error);
          return false;
      }
  }

  async createSimplePolicy(name: string, role: string, classification: string, action: string): Promise<Policy | null> {
      try {
          // Construct a CheckRequest as per backend requirement to define the scope
          const body = {
              principal: { type: 'principal', uri: 'template', attributes: { role: role } },
              resource: { type: 'resource', uri: 'template', attributes: { classification: classification } },
              action: action
          };

          const response = await fetch(`${this.baseUrl}/eunomia/admin/policies/simple?name=${encodeURIComponent(name)}`, {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify(body)
          });

          if (response.ok) {
              return await response.json();
          }
          return null;
      } catch (error) {
          console.error("Error creating simple policy:", error);
          return null;
      }
  }

  // --- Entity Management (Registry) ---

  async getEntities(): Promise<Entity[]> {
      try {
          const response = await fetch(`${this.baseUrl}/eunomia/admin/fetchers/registry/entities`);
          if (response.ok) {
              return await response.json();
          }
          return [];
      } catch (error) {
          console.error("Error fetching entities:", error);
          return [];
      }
  }

  async createEntity(uri: string, type: string, attributes: Attribute[]): Promise<Entity | null> {
      try {
          const body = {
              uri: uri,
              type: type,
              attributes: attributes
          };

          const response = await fetch(`${this.baseUrl}/eunomia/admin/fetchers/registry/entities`, {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify(body)
          });

          if (response.ok) {
              return await response.json();
          }
          return null;
      } catch (error) {
          console.error("Error creating entity:", error);
          return null;
      }
  }

  async deleteEntity(uri: string): Promise<boolean> {
      try {
          const response = await fetch(`${this.baseUrl}/eunomia/admin/fetchers/registry/entities/${encodeURIComponent(uri)}`, {
              method: 'DELETE'
          });
          return response.ok;
      } catch (error) {
          console.error("Error deleting entity:", error);
          return false;
      }
  }

  // --- Data Catalog ---

  async getTables(): Promise<TableInfo[]> {
      try {
          const response = await fetch(`${this.baseUrl}/datasources/tables`);
          if (response.ok) {
              return await response.json();
          }
          return [];
      } catch (error) {
          console.error("Error fetching tables:", error);
          return [];
      }
  }

  async getTableMetadata(tableName: string): Promise<string> {
      try {
          const response = await fetch(`${this.baseUrl}/datasources/metadata/${tableName}`);
          if (response.ok) {
              const json = await response.json();
              return json.content || "";
          }
          return "";
      } catch (error) {
          console.error("Error fetching metadata:", error);
          return "";
      }
  }

  async saveTableMetadata(tableName: string, content: string): Promise<boolean> {
      try {
          const response = await fetch(`${this.baseUrl}/datasources/metadata/${tableName}`, {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({ content })
          });
          return response.ok;
      } catch (error) {
          console.error("Error saving metadata:", error);
          return false;
      }
  }

  async generateTableMetadata(tableName: string): Promise<string> {
      try {
          const response = await fetch(`${this.baseUrl}/datasources/generate/${tableName}`, {
              method: 'POST'
          });
          if (response.ok) {
              const json = await response.json();
              return json.content || "";
          }
          return "Error generating metadata.";
      } catch (error) {
          console.error("Error generating metadata:", error);
          return "Error generating metadata.";
      }
  }

  async getTableSample(tableName: string): Promise<any[]> {
      try {
          const response = await fetch(`${this.baseUrl}/datasources/sample/${tableName}`);
          if (response.ok) {
              const json = await response.json();
              return json.data || [];
          }
          return [];
      } catch (error) {
          console.error("Error fetching sample:", error);
          return [];
      }
  }
}

export const backendService = new BackendService();
