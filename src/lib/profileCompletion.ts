import type { UserProfile } from '@/lib/api';

// Port of web/src/lib/profileCompletion.ts — name/email are always present
// (required at registration); phone/businessName/primaryLocation are the
// self-editable fields. A simple filled/total ratio, not role-aware (same
// known simplification as web).
const FIELDS: (keyof UserProfile)[] = ['name', 'email', 'phone', 'businessName', 'primaryLocation'];

export function profileCompletionPercent(user: UserProfile): number {
  const filled = FIELDS.filter((field) => !!user[field]).length;
  return Math.round((filled / FIELDS.length) * 100);
}
