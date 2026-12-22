import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Remembers that this install has already seen the welcome screen, so it is
// shown once. It holds no personal information. Same storage approach as
// visitor.ts: the OS keystore on the phone, localStorage on web (dev only).
const WELCOME_KEY = 'estateai_welcome_seen';

export async function hasSeenWelcome(): Promise<boolean> {
  try {
    const value =
      Platform.OS === 'web'
        ? (globalThis as { localStorage?: Storage }).localStorage?.getItem(WELCOME_KEY) ?? null
        : await SecureStore.getItemAsync(WELCOME_KEY);
    return value === '1';
  } catch {
    // Storage unreadable: skip the welcome rather than block the app.
    return true;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      (globalThis as { localStorage?: Storage }).localStorage?.setItem(WELCOME_KEY, '1');
    } else {
      await SecureStore.setItemAsync(WELCOME_KEY, '1');
    }
  } catch {
    // Not being able to save only means the welcome may show once more.
  }
}
