export type ChannelType = 'chat' | 'email' | 'ticket';

export type Intent =
  | 'general_inquiry'
  | 'order_tracking'
  | 'refund_request'
  | 'technical_issue'
  | 'billing_query'
  | 'escalation_needed';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface IncomingMessage {
  id: string;
  channel: ChannelType;
  userId: string;
  sessionId: string;
  content: string;
  metadata: Record<string, any>;
  timestamp: Date;
}

export interface ClassifierOutput {
  intent: Intent;
  priority: Priority;
  confidence: number;
  entities: Record<string, string>;
}

export interface RetrievalOutput {
  chunks: Array<{ content: string; score: number; source: string }>;
  queryUsed: string;
}

export interface ActionOutput {
  toolUsed: string | null;
  result: Record<string, any> | null;
  success: boolean;
  error?: string;
}

export interface EscalationOutput {
  shouldEscalate: boolean;
  reason?: string;
  assignedTo?: string;
}

export interface AgentContext {
  message: IncomingMessage;
  classification?: ClassifierOutput;
  retrieval?: RetrievalOutput;
  action?: ActionOutput;
  escalation?: EscalationOutput;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface FinalResponse {
  sessionId: string;
  content: string;
  intent: Intent;
  priority: Priority;
  escalated: boolean;
  toolsUsed: string[];
  agentLatencies: Record<string, number>;
  timestamp: Date;
}
