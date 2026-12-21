import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// The JWT lives in the OS keystore (Android Keystore / iOS Keychain) via
// expo-secure-store — NOT AsyncStorage, which is plain text on disk. The web
// build of the app has no secure store, so it falls back to localStorage
// (dev convenience only; the shipped product is the native app).
const TOKEN_KEY = 'estateai_token';
// Last known profile, so a launch without network still shows you signed in.
const PROFILE_KEY = 'estateai_profile';

// In-memory copy so every request can read the token synchronously instead
// of awaiting the keystore on each call. Populated by loadToken() at boot.
let cached: string | null = null;
// False after signing in without "Remember me": nothing is written to the phone.
let persist = true;

export function getCachedToken(): string | null {
  return cached;
}

export async function loadToken(): Promise<string | null> {
  try {
    cached =
      Platform.OS === 'web'
        ? (globalThis as { localStorage?: Storage }).localStorage?.getItem(TOKEN_KEY) ?? null
        : await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (err) {
    console.warn('Could not read the saved session:', err);
    cached = null;
  }
  return cached;
}

export async function saveToken(token: string, remember = true): Promise<void> {
  if (!remember) await clearToken();
  persist = remember;
  cached = token;
  if (!remember) return;
  if (Platform.OS === 'web') {
    (globalThis as { localStorage?: Storage }).localStorage?.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Swaps in a new token, keeping the "remember me" choice made at sign-in.
export async function replaceToken(token: string): Promise<void> {
  await saveToken(token, persist);
}

export async function clearToken(): Promise<void> {
  cached = null;
  persist = true;
  if (Platform.OS === 'web') {
    (globalThis as { localStorage?: Storage }).localStorage?.removeItem(TOKEN_KEY);
    (globalThis as { localStorage?: Storage }).localStorage?.removeItem(PROFILE_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(PROFILE_KEY);
}

export async function loadProfile<T>(): Promise<T | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? (globalThis as { localStorage?: Storage }).localStorage?.getItem(PROFILE_KEY) ?? null
        : await SecureStore.getItemAsync(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

// Best effort: failing to cache the profile must never break sign-in.
export async function saveProfile(profile: unknown): Promise<void> {
  if (!persist) return;
  try {
    const raw = JSON.stringify(profile);
    if (Platform.OS === 'web') {
      (globalThis as { localStorage?: Storage }).localStorage?.setItem(PROFILE_KEY, raw);
      return;
    }
    await SecureStore.setItemAsync(PROFILE_KEY, raw);
  } catch {
    // ignore
  }
}
