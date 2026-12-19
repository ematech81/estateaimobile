import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// The JWT lives in the OS keystore (Android Keystore / iOS Keychain) via
// expo-secure-store — NOT AsyncStorage, which is plain text on disk. The web
// build of the app has no secure store, so it falls back to localStorage
// (dev convenience only; the shipped product is the native app).
const TOKEN_KEY = 'estateai_token';

// In-memory copy so every request can read the token synchronously instead
// of awaiting the keystore on each call. Populated by loadToken() at boot.
let cached: string | null = null;

export function getCachedToken(): string | null {
  return cached;
}

export async function loadToken(): Promise<string | null> {
  try {
    cached =
      Platform.OS === 'web'
        ? (globalThis as { localStorage?: Storage }).localStorage?.getItem(TOKEN_KEY) ?? null
        : await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    cached = null;
  }
  return cached;
}

export async function saveToken(token: string): Promise<void> {
  cached = token;
  if (Platform.OS === 'web') {
    (globalThis as { localStorage?: Storage }).localStorage?.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  cached = null;
  if (Platform.OS === 'web') {
    (globalThis as { localStorage?: Storage }).localStorage?.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
