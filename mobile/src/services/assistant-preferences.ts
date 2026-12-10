import { authenticatedRequest } from './api';

export type AssistantPreferences = {
  response_style: 'concise' | 'detailed';
  financial_focus: 'balanced' | 'savings' | 'budgets' | 'cashflow' | 'risk';
  reserve_minor: number | null;
};

export type PersonalizationSnapshot = {
  preferences: AssistantPreferences;
  reserve_checks: Array<{
    kind: 'current_balance' | 'projected_closing_balance' | 'lowest_projected_balance';
    balance_minor: number;
    difference_minor: number;
    status: 'below_target' | 'at_or_above_target';
    date: string | null;
  }>;
  source: 'account_preferences';
};

type AccountPreferences = {
  account_id: string;
  currency: 'PLN';
  preferences: AssistantPreferences;
};

export async function getAssistantPreferences(accountId: string): Promise<AssistantPreferences> {
  const result = await authenticatedRequest<AccountPreferences>(
    `/api/v1/ml/assistant/preferences/${encodeURIComponent(accountId)}`, { method: 'GET' }
  );
  if (result.account_id !== accountId) throw new Error('Unexpected account response.');
  return result.preferences;
}

export async function saveAssistantPreferences(accountId: string, preferences: AssistantPreferences): Promise<AssistantPreferences> {
  const result = await authenticatedRequest<AccountPreferences>(
    `/api/v1/ml/assistant/preferences/${encodeURIComponent(accountId)}`,
    { method: 'POST', body: preferences }
  );
  if (result.account_id !== accountId) throw new Error('Unexpected account response.');
  return result.preferences;
}
