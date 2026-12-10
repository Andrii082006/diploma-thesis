import {
  clearAuthTokens,
  getAuthTokens,
  saveAuthTokens,
} from './auth-storage';

export type DatabaseHealth = {
  status: 'ok' | 'error';
  engine: string;
  database: string;
};

export type HealthResponse = {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  database: DatabaseHealth;
};

export type User = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  base_currency: string;
  status:
    | 'active'
    | 'blocked'
    | 'deleted';
  created_at: string;
};

export type RegisterRequest = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  accepted_terms: true;
};

export type RegisterResponse = {
  message: string;
  user: User;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthTokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
  refresh_expires_in: number;
  user: User;
};

export type LogoutResponse = {
  message: string;
};

export type Account = {
  id: string;
  name: string;
  masked_number: string;
  currency: string;
  balance_minor: number;
  available_balance_minor: number;
  status: 'active' | 'blocked';
};

export type Transaction = {
  id: string;
  account_id: string;
  merchant: string;
  description: string;
  category: string;
  amount_minor: number;
  currency: string;
  booked_at: string;
  status:
    | 'completed'
    | 'pending';
  risk_level:
    | 'normal'
    | 'elevated';
  classification_confidence: number;
  classification_model_version: string;
  anomaly_score: number;
  anomaly_model_version: string;
  explanation: string[];
};

export type RecentTransaction = {
  id: string;
  account_id: string;
  merchant: string;
  category: string;
  amount_minor: number;
  currency: string;
  booked_at: string;
  risk_level:
    | 'normal'
    | 'elevated';
};

export type BudgetSummary = {
  limit_minor: number;
  spent_minor: number;
  remaining_minor: number;
  usage_percentage: number;
};

export type ForecastPreview = {
  source: 'prototype_heuristic';
  method: string;
  predicted_balance_minor: number;
  expected_monthly_expenses_minor: number;
};

export type FinancialInsight = {
  kind:
    | 'security'
    | 'spending'
    | 'cash_flow';
  title: string;
  message: string;
};

export type DashboardResponse = {
  currency: string;
  total_balance_minor: number;
  monthly_income_minor: number;
  monthly_expenses_minor: number;
  monthly_net_minor: number;
  unusual_transactions_count: number;
  budget: BudgetSummary;
  forecast: ForecastPreview;
  recent_transactions:
    RecentTransaction[];
  insights: FinancialInsight[];
};

export type CategorySpending = {
  category: string;
  amount_minor: number;
  share_percentage: number;
};

export type CategoryBudget = {
  category: string;
  limit_minor: number;
  spent_minor: number;
  remaining_minor: number;
  usage_percentage: number;
};

export type AnalyticsResponse = {
  currency: string;
  period_label: string;
  period_start: string;
  period_end: string;
  income_minor: number;
  expenses_minor: number;
  net_minor: number;
  unusual_transactions_count: number;
  categories: CategorySpending[];
  budgets: CategoryBudget[];
  forecast: ForecastPreview;
  insights: FinancialInsight[];
};

export type AssistantIntent =
  | 'balance'
  | 'category_spending'
  | 'largest_category'
  | 'unusual_transactions'
  | 'income'
  | 'expenses'
  | 'recent_transactions'
  | 'restricted_action'
  | 'unsupported';

export type AssistantToolExecution = {
  name: string;
  status:
    | 'completed'
    | 'blocked';
  result_count:
    | number
    | null;
};

export type AssistantResponse = {
  answer: string;
  intent: AssistantIntent;
  tool:
    | AssistantToolExecution
    | null;
  data_source:
    | 'mongodb'
    | 'none';
  period:
    | string
    | null;
  disclaimer: string;
};

type ApiErrorPayload = {
  detail?:
    | string
    | Array<{
        msg?: string;
        loc?: Array<
          string | number
        >;
      }>;
};

type AuthenticatedRequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
};

const configuredApiUrl =
  process.env.EXPO_PUBLIC_API_URL;

export const API_BASE_URL =
  configuredApiUrl?.replace(
    /\/$/,
    ''
  ) ??
  'http://127.0.0.1:8000';

export class ApiError extends Error {
  status: number;

  constructor(
    message: string,
    status: number
  ) {
    super(message);

    this.name = 'ApiError';
    this.status = status;
  }
}

async function getErrorMessage(
  response: Response
): Promise<string> {
  try {
    const data =
      (await response.json()) as ApiErrorPayload;

    if (
      typeof data.detail ===
      'string'
    ) {
      return data.detail;
    }

    if (
      Array.isArray(
        data.detail
      ) &&
      data.detail.length > 0
    ) {
      return data.detail
        .map(
          (item) =>
            item.msg
        )
        .filter(Boolean)
        .join(' ');
    }
  } catch {
    // Use fallback message.
  }

  return (
    'API request failed with '
    + `status ${response.status}.`
  );
}

async function handleResponse<T>(
  response: Response
): Promise<T> {
  if (!response.ok) {
    const message =
      await getErrorMessage(
        response
      );

    throw new ApiError(
      message,
      response.status
    );
  }

  return (
    await response.json()
  ) as T;
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/health`,
    {
      method: 'GET',
      headers: {
        Accept:
          'application/json',
      },
    }
  );

  return handleResponse<HealthResponse>(
    response
  );
}

export async function registerUser(
  payload: RegisterRequest
): Promise<RegisterResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/auth/register`,
    {
      method: 'POST',
      headers: {
        Accept:
          'application/json',
        'Content-Type':
          'application/json',
      },
      body: JSON.stringify(
        payload
      ),
    }
  );

  return handleResponse<RegisterResponse>(
    response
  );
}

export async function loginUser(
  payload: LoginRequest
): Promise<AuthTokenResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/auth/login`,
    {
      method: 'POST',
      headers: {
        Accept:
          'application/json',
        'Content-Type':
          'application/json',
      },
      body: JSON.stringify(
        payload
      ),
    }
  );

  return handleResponse<AuthTokenResponse>(
    response
  );
}

export async function refreshAuthTokens(
  refreshToken: string
): Promise<AuthTokenResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/auth/refresh`,
    {
      method: 'POST',
      headers: {
        Accept:
          'application/json',
        'Content-Type':
          'application/json',
      },
      body: JSON.stringify({
        refresh_token:
          refreshToken,
      }),
    }
  );

  return handleResponse<AuthTokenResponse>(
    response
  );
}

export async function logoutUser(
  refreshToken: string
): Promise<LogoutResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/auth/logout`,
    {
      method: 'POST',
      headers: {
        Accept:
          'application/json',
        'Content-Type':
          'application/json',
      },
      body: JSON.stringify({
        refresh_token:
          refreshToken,
      }),
    }
  );

  return handleResponse<LogoutResponse>(
    response
  );
}

let refreshPromise:
  | Promise<string>
  | null = null;

async function getRefreshedAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise =
    (async () => {
      const {
        refreshToken,
      } =
        await getAuthTokens();

      if (!refreshToken) {
        await clearAuthTokens();

        throw new ApiError(
          'Authentication is required.',
          401
        );
      }

      try {
        const response =
          await refreshAuthTokens(
            refreshToken
          );

        await saveAuthTokens(
          response.access_token,
          response.refresh_token
        );

        return response.access_token;
      } catch (error) {
        if (
          error instanceof
            ApiError &&
          (
            error.status ===
              401 ||
            error.status ===
              403
          )
        ) {
          await clearAuthTokens();
        }

        throw error;
      }
    })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function authenticatedRequest<T>(
  path: string,
  options: AuthenticatedRequestOptions = {},
  streamOptions?: { read: (response: Response) => Promise<T>; transport?: typeof fetch }
): Promise<T> {
  const {
    accessToken,
    refreshToken,
  } = await getAuthTokens();

  let token =
    accessToken;

  if (!token) {
    if (!refreshToken) {
      throw new ApiError(
        'Authentication is required.',
        401
      );
    }

    token =
      await getRefreshedAccessToken();
  }

  const method =
    options.method ??
    'GET';

  const createRequest = (
    accessTokenValue: string
  ) => {
    return (streamOptions?.transport ?? fetch)(
      `${API_BASE_URL}${path}`,
      {
        method,
        headers: {
          Accept:
            'application/json',
          Authorization:
            `Bearer ${accessTokenValue}`,
          ...(options.body
            ? {
                'Content-Type':
                  'application/json',
              }
            : {}),
        },
        body:
          options.body ===
          undefined
            ? undefined
            : JSON.stringify(
                options.body
              ),
      }
    );
  };

  let response =
    await createRequest(
      token
    );

  if (
    response.status === 401
  ) {
    const refreshedToken =
      await getRefreshedAccessToken();

    response =
      await createRequest(
        refreshedToken
      );
  }

  return (streamOptions && response.ok ? streamOptions.read(response) : handleResponse<T>(
    response
  ));
}

export async function getCurrentUser(): Promise<User> {
  return authenticatedRequest<User>(
    '/api/v1/auth/me'
  );
}

export async function getAccounts(): Promise<Account[]> {
  return authenticatedRequest<
    Account[]
  >(
    '/api/v1/accounts'
  );
}

export async function getAccount(
  accountId: string
): Promise<Account> {
  return authenticatedRequest<Account>(
    `/api/v1/accounts/${encodeURIComponent(
      accountId
    )}`
  );
}

export async function getAccountTransactions(
  accountId: string
): Promise<Transaction[]> {
  return authenticatedRequest<
    Transaction[]
  >(
    `/api/v1/accounts/${encodeURIComponent(
      accountId
    )}/transactions`
  );
}

export async function getTransaction(
  transactionId: string
): Promise<Transaction> {
  return authenticatedRequest<Transaction>(
    `/api/v1/transactions/${encodeURIComponent(
      transactionId
    )}`
  );
}

export async function getDashboard(): Promise<DashboardResponse> {
  return authenticatedRequest<DashboardResponse>(
    '/api/v1/dashboard'
  );
}

export async function getAnalytics(): Promise<AnalyticsResponse> {
  return authenticatedRequest<AnalyticsResponse>(
    '/api/v1/analytics'
  );
}

export async function sendAssistantMessage(
  message: string
): Promise<AssistantResponse> {
  return authenticatedRequest<AssistantResponse>(
    '/api/v1/assistant/message',
    {
      method: 'POST',
      body: {
        message,
      },
    }
  );
}