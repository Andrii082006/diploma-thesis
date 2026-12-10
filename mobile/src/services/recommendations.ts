import { authenticatedRequest } from './api';

export type RecommendationPriority =
  | 'high'
  | 'medium'
  | 'low'
  | 'info';

export type RecommendationKind =
  | 'negative_balance'
  | 'negative_cashflow'
  | 'spending_concentration'
  | 'spending_increase'
  | 'unusual_transactions'
  | 'insufficient_history'
  | 'stable_profile'
  | 'budget_near_limit'
  | 'budget_limit_reached';

export type RecommendationSource =
  | 'forecasting'
  | 'cashflow_analysis'
  | 'category_analysis'
  | 'anomaly_detection'
  | 'history_analysis';

export type RecommendationEvidence = {
  label: string;
  value: number | string;
  unit: string;
};

export type RecommendationFeedback =
  | 'helpful'
  | 'not_helpful'
  | 'dismissed';

export type FeedbackAction =
  | RecommendationFeedback
  | 'clear';

export type FinancialRecommendation = {
  fingerprint: string | null;
  feedback: RecommendationFeedback | null;
  id: string;
  kind: RecommendationKind;
  priority: RecommendationPriority;
  source: RecommendationSource;

  title: string;
  message: string;
  suggested_action: string;

  evidence: RecommendationEvidence[];
};

export type RecommendationResponse = {
  account_id: string;
  account_name: string;
  currency: string;

  engine_version: string;
  engine_type: string;

  analysis_start: string;
  analysis_end: string;

  history_days: number;
  previous_period_available: boolean;

  current_balance_minor: number;

  total_income_minor: number;
  total_expense_minor: number;
  net_cashflow_minor: number;

  unusual_transactions_count: number;

  forecast_status:
    | 'ok'
    | 'insufficient_history'
    | 'unavailable';

  forecast_model_version: string | null;

  recommendations_count: number;

  recommendations: FinancialRecommendation[];

  data_source: 'mongodb';
  disclaimer: string;
};

export async function getAccountRecommendations(
  accountId: string
): Promise<RecommendationResponse> {
  const path =
    `/api/v1/ml/recommendations/${encodeURIComponent(accountId)}`;

  return authenticatedRequest<RecommendationResponse>(
    path,
    {
      method: 'GET',
    }
  );
}

export type RecommendationFeedbackResponse = {
  account_id: string;
  recommendation_id: string;
  fingerprint: string;
  feedback: RecommendationFeedback | null;
  message: string;
};

export async function saveRecommendationFeedback(
  accountId: string,
  recommendationId: string,
  fingerprint: string,
  action: FeedbackAction
): Promise<RecommendationFeedbackResponse> {
  const path =
    `/api/v1/ml/recommendations/${encodeURIComponent(accountId)}/feedback`;

  return authenticatedRequest<RecommendationFeedbackResponse>(
    path,
    {
      method: 'POST',
      body: {
        recommendation_id: recommendationId,
        fingerprint,
        action,
      },
    }
  );
}
