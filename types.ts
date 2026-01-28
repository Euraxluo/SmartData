export enum MessageRole {
  User = 'user',
  Model = 'model',
  System = 'system'
}

export interface ChartDataPoint {
  name: string;
  value: number;
  secondaryValue?: number;
}

export interface PlanningStepDetails {
  dataSource?: string; // e.g., "T_WAYBILL_DETAIL_H (近30天)"
  reasoning?: string; // e.g., "对比当前时效与历史同期均值"
}

export interface PlanningStep {
  id: number;
  title: string;
  status: 'pending' | 'loading' | 'completed';
  description?: string;
  details?: PlanningStepDetails;
}

export interface SubscriptionConfig {
  id: string;
  title: string;
  frequency: string;
  channel?: string;
}

export interface ClarificationOption {
  label: string;
  value: string; // The text to send back to the bot
}

export interface ClarificationConfig {
  question: string;
  options: ClarificationOption[];
}

export interface MessageFeedback {
  type: 'like' | 'dislike' | null;
  comment?: string;
  isCommentOpen?: boolean; // UI state for the comment box
  isSubmitted?: boolean; // UI state for submission status
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  isPlanning?: boolean; // If true, displays planning UI
  planningSteps?: PlanningStep[];
  hasChart?: boolean;
  chartData?: ChartDataPoint[];
  chartType?: 'line' | 'bar' | 'pie';
  hasSubscription?: boolean;
  subscription?: Omit<SubscriptionConfig, 'id'>;
  subscriptionStatus?: 'pending' | 'accepted' | 'rejected'; // Track user decision
  hasClarification?: boolean;
  clarification?: ClarificationConfig;
  feedback?: MessageFeedback;
}

export interface Insight {
  id: string;
  title: string;
  content: string; // Markdown supported
  level: 'info' | 'warning' | 'success';
  date: string;
}

export interface UserContext {
  role: 'HQ' | 'Province' | 'Site' | 'Driver';
  region: string;
}

export interface TableInfo {
  name: string;
  has_metadata: boolean;
  row_count?: number;
  column_count?: number;
}

export interface EunomiaAttribute {
  key: string;
  value: any;
  updated_at?: string;
  registered_at?: string;
}

export interface EunomiaEntity {
  uri: string;
  type: 'principal' | 'resource';
  attributes: EunomiaAttribute[];
  registered_at: string;
}

export interface EntityCreateRequest {
  uri?: string;
  type: 'principal' | 'resource';
  attributes: Record<string, any>;
}
