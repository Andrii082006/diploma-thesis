import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY =
  'ai-banking-access-token';

const REFRESH_TOKEN_KEY =
  'ai-banking-refresh-token';

export type StoredAuthTokens = {
  accessToken: string | null;
  refreshToken: string | null;
};

async function saveValue(
  key: string,
  value: string
): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        key,
        value
      );
    }

    return;
  }

  await SecureStore.setItemAsync(
    key,
    value
  );
}

async function getValue(
  key: string
): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.localStorage.getItem(
      key
    );
  }

  return SecureStore.getItemAsync(
    key
  );
}

async function removeValue(
  key: string
): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(
        key
      );
    }

    return;
  }

  await SecureStore.deleteItemAsync(
    key
  );
}

export async function saveAuthTokens(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  await Promise.all([
    saveValue(
      ACCESS_TOKEN_KEY,
      accessToken
    ),
    saveValue(
      REFRESH_TOKEN_KEY,
      refreshToken
    ),
  ]);
}

export async function getAuthTokens(): Promise<
  StoredAuthTokens
> {
  const [
    accessToken,
    refreshToken,
  ] = await Promise.all([
    getValue(ACCESS_TOKEN_KEY),
    getValue(REFRESH_TOKEN_KEY),
  ]);

  return {
    accessToken,
    refreshToken,
  };
}

export async function clearAuthTokens(): Promise<void> {
  await Promise.all([
    removeValue(ACCESS_TOKEN_KEY),
    removeValue(REFRESH_TOKEN_KEY),
  ]);
}