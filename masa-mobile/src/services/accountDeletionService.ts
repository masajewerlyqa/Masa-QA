import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

import { getSupabase } from '../api/client';
import { sitePostJsonAuthed } from '../api/siteApi';

/**
 * Permanent account deletion (Google Play and App Store requirement).
 *
 * Calls the same `/api/account/delete` route the website uses. The route
 * derives the account to delete from the verified Bearer token, so no user id
 * is sent from here. Deleting `auth.users` needs the service role, which must
 * never ship in the app bundle, so this cannot be done with a direct Supabase call.
 *
 * Accounts linked to Sign in with Apple re-authorize first so the server can
 * revoke Apple's tokens (App Store Guideline 5.1.1(v)).
 */
async function appleAuthorizationCodeIfLinked(): Promise<string | null> {
  if (Platform.OS !== 'ios') return null;
  const { data } = await getSupabase().auth.getUser();
  const linked = (data.user?.identities ?? []).some((identity) => identity.provider === 'apple');
  if (!linked || !(await AppleAuthentication.isAvailableAsync())) return null;
  try {
    const credential = await AppleAuthentication.signInAsync({ requestedScopes: [] });
    return credential.authorizationCode ?? null;
  } catch {
    return null;
  }
}

export async function deleteOwnAccount(): Promise<{ ok: true } | { ok: false; error: string }> {
  const appleAuthorizationCode = await appleAuthorizationCodeIfLinked();
  const result = await sitePostJsonAuthed<{ ok: boolean; error?: string }>(
    '/api/account/delete',
    appleAuthorizationCode ? { appleAuthorizationCode } : {},
  );

  if (!result.ok) return { ok: false, error: result.error };
  if (!result.data?.ok) {
    return { ok: false, error: result.data?.error ?? 'Something went wrong. Please try again.' };
  }
  return { ok: true };
}
