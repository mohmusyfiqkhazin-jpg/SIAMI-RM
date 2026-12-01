import { PJ_OPTIONS, PjUnit } from '../data/instruments';
import { UserProfile } from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'mohmusyfiqkhazin@gmail.com';

export function isOfficialDivision(unit?: string | null): unit is PjUnit {
  return Boolean(unit && (PJ_OPTIONS as readonly string[]).includes(unit));
}

export function isOperatorLpmUser(
  userEmail?: string | null,
  profile?: UserProfile | null
): boolean {
  const normalizedEmail = (userEmail || '').trim().toLowerCase();
  if (normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  return profile?.role === 'ADMIN';
}

export function getLockedDivision(
  userEmail?: string | null,
  profile?: UserProfile | null
): PjUnit | null {
  if (isOperatorLpmUser(userEmail, profile)) return null;
  if (profile?.role === 'AUDITEE' && isOfficialDivision(profile.unitId)) {
    return profile.unitId;
  }
  return null;
}

export async function emailToAssignmentId(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
