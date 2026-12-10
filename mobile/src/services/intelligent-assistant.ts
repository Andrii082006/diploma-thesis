import { Platform as StreamingPlatform } from 'react-native';
import { fetch as expoFetch } from 'expo/fetch';
import { authenticatedRequest } from './api';

export type AssistantToolName =
  | 'account_balance'
  | 'financial_forecast'
  | 'personal_budgets'
  | 'recommendations'
  | 'cashflow_analysis'
  | 'anomaly_analysis'
  | 'category_analysis'
  | 'transaction_search'
  | 'what_if_simulation'
  | 'savings_goals'
  | 'financial_alerts';

export type AssistantToolStatus =
  | 'completed'
  | 'unavailable'
  | 'insufficient_history';

export type AssistantToolResult = {
  name: AssistantToolName;
  status: AssistantToolStatus;
  title: string;
  summary: string;
  data: Record<string, unknown>;
};

import type { PersonalizationSnapshot } from './assistant-preferences';

export type EvidenceSource = {
  tool: string;
  title: string;
  status: 'completed' | 'unavailable' | 'insufficient_history';
  method: string;
  limitation: string;
  reported_metadata: Record<string, string>;
};
export type ExplainabilitySnapshot = {
  version: 'evidence-1.0.0';
  planner_mode: string | null;
  response_mode: string | null;
  planner_model: string | null;
  response_model: string | null;
  planner_latency_ms: number | null;
  response_latency_ms: number | null;
  response_status: string;
  sources: EvidenceSource[];
};

export type IntelligentAssistantResponse = {
  explainability?: ExplainabilitySnapshot | null;
  personalization?: PersonalizationSnapshot | null;
  conversation_id: string | null;
  resolved_message: string | null;
  context_used: boolean;

  planner_mode?:
    | 'llm'
    | 'rule_based'
    | 'rule_based_fallback';

  planner_model?: string | null;

  planner_version?: string | null;

  planner_latency_ms?: number | null;

  fallback_reason?: string | null;

  response_mode?:
    | 'deterministic'
    | 'llm_generated'
    | 'deterministic_fallback';

  response_model?: string | null;

  response_generator_version?: string | null;

  response_latency_ms?: number | null;

  response_fallback_reason?: string | null;

  account_id: string;
  account_name: string;
  currency: string;

  assistant_version: string;
  assistant_type: string;

  answer: string;

  status:
    | 'completed'
    | 'partial'
    | 'unsupported';

  intents: AssistantToolName[];
  tools: AssistantToolResult[];

  suggested_questions: string[];

  disclaimer: string;
};

export async function queryIntelligentAssistant(
  accountId: string,
  message: string,
  conversationId: string | null = null
): Promise<IntelligentAssistantResponse> {
  return authenticatedRequest<IntelligentAssistantResponse>(
    '/api/v1/ml/assistant/query',
    {
      method: 'POST',
      body: {
        account_id: accountId,
        conversation_id: conversationId,
        message,
      },
    }
  );
}

export type ConversationSummary = {
  id: string;
  account_id: string;
  title: string;
  turn_count: number;
  created_at: string;
  updated_at: string;
};

export type ConversationTurn = {
  id: string;
  question: string;
  response: IntelligentAssistantResponse;
  created_at: string;
};

export type ConversationDetail =
  ConversationSummary & {
    turns: ConversationTurn[];
  };

export async function getAssistantConversations(
  accountId: string
): Promise<ConversationSummary[]> {
  return authenticatedRequest<ConversationSummary[]>(
    `/api/v1/ml/assistant/conversations?account_id=${encodeURIComponent(accountId)}`,
    { method: 'GET' }
  );
}

export async function getAssistantConversation(
  accountId: string,
  conversationId: string
): Promise<ConversationDetail> {
  const path =
    `/api/v1/ml/assistant/conversations/${encodeURIComponent(conversationId)}` +
    `?account_id=${encodeURIComponent(accountId)}`;

  return authenticatedRequest<ConversationDetail>(
    path,
    { method: 'GET' }
  );
}

export type AssistantStreamProgress = {
  stage: string;
  text: string;
};

const STREAM_STAGE_LABELS: Record<string, string> = {
  starting: 'Preparing your request...',
  planning: 'Selecting financial tools...',
  executing: 'Analyzing financial data...',
  validating: 'Preparing and validating the response...',
  saving: 'Saving the conversation...',
  delivering: 'Delivering the validated response...',
};

export async function queryIntelligentAssistantStreaming(
  accountId: string,
  message: string,
  conversationId: string | null,
  onProgress: (progress: AssistantStreamProgress) => void
): Promise<IntelligentAssistantResponse> {
  
  const transport: typeof fetch = StreamingPlatform.OS === 'web' ? fetch : (expoFetch as unknown as typeof fetch);
  let stage = 'Connecting to the assistant...';
  let answer = '';
  onProgress({ stage, text: answer });

  return authenticatedRequest<IntelligentAssistantResponse>(
    '/api/v1/ml/assistant/query/stream',
    {
      method: 'POST',
      body: {
        account_id: accountId,
        conversation_id: conversationId,
        message,
      },
    },
    {
      transport,
      read: async response => {
        const type = response.headers.get('content-type') ?? '';
        if (!type.includes('application/x-ndjson') || !response.body?.getReader) {
          throw new Error('Streaming is unavailable. Check chat history before retrying.');
        }
        const reader = response.body.getReader();
        let pending = '';
        let completed = false;
        let result: IntelligentAssistantResponse | undefined;
        const publish = () => onProgress({ stage, text: answer });
        const processLine = (line: string) => {
          if (!line.trim()) return;
          const event = JSON.parse(line);
          switch (event.type) {
            case 'heartbeat':
              return;
            case 'stage':
              stage = STREAM_STAGE_LABELS[event.stage] ?? 'Processing request...';
              publish();
              return;
            case 'delta':
              if (typeof event.text !== 'string') throw new Error('Invalid stream text.');
              answer += event.text;
              publish();
              return;
            case 'error':
              throw new Error(typeof event.message === 'string'
                ? event.message : 'Assistant request failed.');
            case 'result': {
              const value = event.response as IntelligentAssistantResponse;
              if (!value || value.account_id !== accountId ||
                  typeof value.answer !== 'string' || value.answer !== answer ||
                  !Array.isArray(value.tools) || !value.conversation_id ||
                  (conversationId !== null && value.conversation_id !== conversationId)) {
                throw new Error('Invalid final assistant response. Check chat history.');
              }
              result = value;
              return;
            }
            default:
              throw new Error('Unexpected assistant stream event.');
          }
        };
        try {
          while (!result) {
            const { done, value } = await reader.read();
            if (done) break;
            // Every wire byte is ASCII. JSON.parse restores Unicode.
            for (let offset = 0; offset < value.length; offset += 4096) {
              pending += String.fromCharCode(...value.subarray(offset, offset + 4096));
            }
            if (pending.length > 2_000_000) throw new Error('Assistant stream exceeded its size limit.');
            let end: number;
            while ((end = pending.indexOf('\n')) >= 0) {
              const line = pending.slice(0, end);
              pending = pending.slice(end + 1);
              processLine(line);
            }
          }
          if (!result) {
            throw new Error('The connection ended before confirmation. Check chat history before retrying.');
          }
          completed = true;
          return result;
        } finally {
          if (!completed) {
            try { await reader.cancel(); } catch { /* disconnected */ }
          }
          try { reader.releaseLock(); } catch { /* already released */ }
        }
      },
    }
  );
}
