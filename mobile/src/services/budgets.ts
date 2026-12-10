import { authenticatedRequest } from './api';

export type BudgetCategory =
  | 'Food'
  | 'Transport'
  | 'Shopping'
  | 'Subscriptions';

export type BudgetStatus =
  | 'not_set'
  | 'within_limit'
  | 'near_limit'
  | 'limit_reached'
  | 'over_limit';

export type BudgetItem = {
  category: BudgetCategory;
  limit_minor: number | null;
  spent_minor: number;
  remaining_minor: number | null;
  usage_percentage: number | null;
  status: BudgetStatus;
};

export type AccountBudgetResponse = {
  account_id: string;
  account_name: string;
  currency: string;

  period_start: string;
  period_end: string;
  period_days: number;
  timezone: string;

  budgets: BudgetItem[];

  data_source: string;
  disclaimer: string;
};

export async function getAccountBudgets(
  accountId: string
): Promise<AccountBudgetResponse> {
  return authenticatedRequest<AccountBudgetResponse>(
    `/api/v1/ml/budgets/${encodeURIComponent(accountId)}`,
    { method: 'GET' }
  );
}

export async function saveAccountBudget(
  accountId: string,
  category: BudgetCategory,
  limitMinor: number
): Promise<AccountBudgetResponse> {
  return authenticatedRequest<AccountBudgetResponse>(
    `/api/v1/ml/budgets/${encodeURIComponent(accountId)}`,
    {
      method: 'POST',
      body: {
        category,
        limit_minor: limitMinor,
      },
    }
  );
}
