import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { isSupabaseConfigured, supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export function getAuthRedirectUri(): string {
  return AuthSession.makeRedirectUri({
    scheme: 'flatpool',
    path: 'auth/callback',
  });
}

function parseParamsFromUrl(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const [withoutHash, hashPart] = url.split('#');
  const queryPart = withoutHash.includes('?') ? withoutHash.split('?')[1] : '';

  for (const segment of [queryPart, hashPart ?? '']) {
    if (!segment) continue;
    const search = new URLSearchParams(segment);
    search.forEach((value, key) => {
      params[key] = value;
    });
  }
  return params;
}

export async function completeOAuthFromUrl(url: string): Promise<boolean> {
  const params = parseParamsFromUrl(url);

  if (params.error_description || params.error) {
    throw new Error(params.error_description || params.error);
  }

  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return true;
  }

  if (params.access_token && params.refresh_token) {
    const { error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) throw error;
    return true;
  }

  return false;
}

export async function signInWithEmail(email: string, password: string) {
  if (!isSupabaseConfigured) {
    throw new Error('Add your Supabase URL and Anon Key to .env first.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(
  fullName: string,
  email: string,
  password: string
) {
  if (!isSupabaseConfigured) {
    throw new Error('Add your Supabase URL and Anon Key to .env first.');
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  if (!isSupabaseConfigured) {
    throw new Error('Add your Supabase URL and Anon Key to .env first.');
  }

  const redirectTo = getAuthRedirectUri();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw error;
    return;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data?.url) {
    throw new Error('Could not start Google Sign-In.');
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type === 'success' && result.url) {
    await completeOAuthFromUrl(result.url);
  } else if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error('Google sign-in was cancelled.');
  }
}

export async function sendPasswordResetEmail(email: string) {
  if (!isSupabaseConfigured) {
    throw new Error('Add your Supabase URL and Anon Key to .env first.');
  }
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Enter your email above to receive a reset link.');
  }
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: getAuthRedirectUri(),
  });
  if (error) throw error;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

