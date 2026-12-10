import { authenticatedRequest } from './api';

export type SavingsGoal = {
  name: string;
  target_minor: number;
  saved_minor: number;
  deadline: string;
};
export type GoalAnalysis = SavingsGoal & {
  remaining_minor: number;
  days_remaining: number;
  progress_percentage: number;
  required_30_day_minor: number | null;
  status: string;
};
export type SavingsGoalsResponse = {
  account_id: string;
  currency: 'PLN';
  revision: number;
  as_of: string;
  history_start: string;
  history_end_exclusive: string;
  history_available: boolean;
  recent_net_cashflow_minor: number | null;
  estimated_30_day_cashflow_minor: number | null;
  combined_required_30_day_minor: number | null;
  combined_status: string;
  goals: GoalAnalysis[];
  disclaimer: string;
};
const path = (accountId: string) => `/api/v1/ml/assistant/savings-goals/${encodeURIComponent(accountId)}`;
export const getSavingsGoals = (accountId: string) => authenticatedRequest<SavingsGoalsResponse>(path(accountId));
export const saveSavingsGoals = (accountId: string, revision: number, goals: SavingsGoal[]) =>
  authenticatedRequest<SavingsGoalsResponse>(path(accountId), { method: 'POST', body: { revision, goals } });
