import {
  authenticatedRequest,
  getAccounts,
} from './api';

export type ForecastHorizon = 7 | 30;

export type ForecastMethod =
  | 'historical_mean'
  | 'ridge_regression';

export type ForecastAccount = {
  id: string;
  name: string;
  currency: string;
  balance_minor: number;
};

export type ForecastPoint = {
  date: string;
  predicted_income_minor: number;
  predicted_expense_minor: number;
  predicted_net_cashflow_minor: number;
  predicted_balance_minor: number;
};

export type AccountForecastResponse = {
  status: 'ok' | 'insufficient_history';

  model_version: string;
  model_type: string;
  method: ForecastMethod | null;

  currency: string;
  as_of: string;
  horizon_days: number;

  history_days: number;
  minimum_history_days: number;
  history_start: string | null;
  history_timezone: string;

  account_id: string;
  account_name: string;

  current_balance_minor: number;
  live_balance_minor: number;
  today_net_cashflow_minor: number;

  projected_balance_minor: number | null;
  projected_income_minor: number | null;
  projected_expense_minor: number | null;
  projected_net_cashflow_minor: number | null;

  backtest_folds: number;
  baseline_mae_minor: number | null;
  ridge_mae_minor: number | null;
  validation_mae_minor: number | null;

  points: ForecastPoint[];
  explanation: string[];

  source: string;
  data_source: string;
};

export async function getForecastAccounts():
  Promise<ForecastAccount[]> {

  const accounts = await getAccounts();

  return accounts
    .filter(
      (account) => account.currency === 'PLN'
    )
    .map((account) => ({
      id: account.id,
      name: account.name,
      currency: account.currency,
      balance_minor: account.balance_minor,
    }));
}

export async function getAccountForecast(
  accountId: string,
  horizonDays: ForecastHorizon
): Promise<AccountForecastResponse> {

  const path =
    `/api/v1/ml/forecast/${encodeURIComponent(accountId)}` +
    `?horizon_days=${horizonDays}`;

  return authenticatedRequest<AccountForecastResponse>(
    path,
    {
      method: 'GET',
    }
  );
}