import {
  API_BASE_URL,
  ApiError,
  refreshAuthTokens,
} from './api';

import {
  clearAuthTokens,
  getAuthTokens,
  saveAuthTokens,
} from './auth-storage';


export type CreateSyntheticTransactionRequest = {
  merchant: string;
  description: string;
  amount_minor: number;
};


export type RiskLevel =
  | 'normal'
  | 'elevated';


export type CreateSyntheticTransactionResponse = {
  id: string;
  account_id: string;

  merchant: string;
  description: string;

  amount_minor: number;
  currency: string;

  category: string;
  predicted_category: string;

  classification_confidence: number;
  classification_model_version: string;
  classification_source: string;

  review_required: boolean;
  confidence_threshold: number;

  anomaly_category: string;
  anomaly_score: number;
  risk_level: RiskLevel;

  anomaly_threshold: number;
  anomaly_model_version: string;
  anomaly_source: string;

  anomaly_explanation: string[];

  new_balance_minor: number;

  booked_at: string;

  message: string;
};


type ErrorPayload = {
  detail?: string;
};


type SendRequestOptions = {
  accountId: string;
  accessToken: string;
  idempotencyKey: string;
  payload: CreateSyntheticTransactionRequest;
};


async function getErrorMessage(
  response: Response
): Promise<string> {
  try {
    const data =
      (await response.json()) as ErrorPayload;

    if (
      typeof data.detail === 'string'
    ) {
      return data.detail;
    }
  } catch {
    // Use fallback message.
  }

  return (
    'Request failed with '
    + `status ${response.status}.`
  );
}


async function sendRequest({
  accountId,
  accessToken,
  idempotencyKey,
  payload,
}: SendRequestOptions): Promise<Response> {
  return fetch(
    (
      `${API_BASE_URL}`
      + `/api/v1/accounts/`
      + `${encodeURIComponent(accountId)}`
      + '/transactions'
    ),
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Idempotency-Key': idempotencyKey,

        'Content-Type':
          'application/json',

        Authorization:
          `Bearer ${accessToken}`,
      },

      body: JSON.stringify(
        payload
      ),
    }
  );
}


export async function createSyntheticTransaction(
  accountId: string,
  payload: CreateSyntheticTransactionRequest,
  idempotencyKey: string
): Promise<CreateSyntheticTransactionResponse> {
  const {
    accessToken,
    refreshToken,
  } = await getAuthTokens();

  if (
    !accessToken
    && !refreshToken
  ) {
    throw new ApiError(
      'Authentication is required.',
      401
    );
  }

  let token = accessToken;

  if (!token) {
    if (!refreshToken) {
      throw new ApiError(
        'Authentication is required.',
        401
      );
    }

    const refreshed =
      await refreshAuthTokens(
        refreshToken
      );

    await saveAuthTokens(
      refreshed.access_token,
      refreshed.refresh_token
    );

    token =
      refreshed.access_token;
  }

  let response =
    await sendRequest({
      accountId,
      accessToken: token,
      idempotencyKey,
      payload,
    });

  if (
    response.status === 401
  ) {
    const stored =
      await getAuthTokens();

    if (
      !stored.refreshToken
    ) {
      await clearAuthTokens();

      throw new ApiError(
        'Authentication is required.',
        401
      );
    }

    try {
      const refreshed =
        await refreshAuthTokens(
          stored.refreshToken
        );

      await saveAuthTokens(
        refreshed.access_token,
        refreshed.refresh_token
      );

      response =
        await sendRequest({
          accountId,

          accessToken:
            refreshed.access_token,

          idempotencyKey,
          payload,
        });
    } catch (error) {
      await clearAuthTokens();

      throw error;
    }
  }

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
  ) as CreateSyntheticTransactionResponse;
}