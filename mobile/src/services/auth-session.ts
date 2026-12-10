import {
  ApiError,
  getCurrentUser,
  LoginRequest,
  loginUser,
  logoutUser,
  User,
} from './api';

import {
  clearAuthTokens,
  getAuthTokens,
  saveAuthTokens,
} from './auth-storage';

export async function signInSession(
  credentials: LoginRequest
): Promise<User> {
  const response =
    await loginUser(credentials);

  await saveAuthTokens(
    response.access_token,
    response.refresh_token
  );

  return response.user;
}

export async function restoreSession(): Promise<
  User | null
> {
  const {
    accessToken,
    refreshToken,
  } = await getAuthTokens();

  if (!accessToken && !refreshToken) {
    return null;
  }

  try {
    return await getCurrentUser();
  } catch (error) {
    if (
      error instanceof ApiError &&
      (
        error.status === 401 ||
        error.status === 403
      )
    ) {
      await clearAuthTokens();

      return null;
    }

    throw error;
  }
}

export async function signOutSession(): Promise<void> {
  const {
    refreshToken,
  } = await getAuthTokens();

  try {
    if (refreshToken) {
      await logoutUser(
        refreshToken
      );
    }
  } finally {
    await clearAuthTokens();
  }
}