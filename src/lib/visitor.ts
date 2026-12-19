import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Anonymous per-install id used to count "unique visitors". It identifies an
// app install, not a person, and carries no personal information. The API
// only accepts /^[A-Za-z0-9_-]{8,64}$/ (api/src/modules/events/event.validation.ts).
const STORAGE_KEY = 'estateai_visitor_id';

let cached: string | null = null;

function generateId(): string {
  const rand = () => Math.random().toString(36).slice(2, 12);
  return `m-${Date.now().toString(36)}-${rand()}${rand()}`;
}

export async function getVisitorId(): Promise<string> {
  if (cached) return cached;
  try {
    const existing =
      Platform.OS === 'web'
        ? (globalThis as { localStorage?: Storage }).localStorage?.getItem(STORAGE_KEY) ?? null
        : await SecureStore.getItemAsync(STORAGE_KEY);
    if (existing) {
      cached = existing;
      return existing;
    }
    const created = generateId();
    if (Platform.OS === 'web') {
      (globalThis as { localStorage?: Storage }).localStorage?.setItem(STORAGE_KEY, created);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, created);
    }
    cached = created;
    return created;
  } catch {
    // Storage unavailable — fall back to a per-launch id.
    cached ??= generateId();
    return cached;
  }
}
