import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { completeOAuthFromUrl, signOutUser } from '../lib/auth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ProfileRow, UserRole } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  profile: ProfileRow | null;
  role: UserRole;
  isLoading: boolean;
  isRefreshingRole: boolean;
  profileError: string | null;
  refreshRole: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function resolveDisplayName(user: User): string {
  const metaFull = user.user_metadata?.full_name;
  if (typeof metaFull === 'string' && metaFull.trim().length > 0) {
    return metaFull.trim();
  }
  const metaName = user.user_metadata?.name;
  if (typeof metaName === 'string' && metaName.trim().length > 0) {
    return metaName.trim();
  }
  if (user.email) {
    const prefix = user.email.split('@')[0]?.trim();
    if (prefix) return prefix;
  }
  return 'Flatmate';
}

async function fetchOrCreateProfile(user: User): Promise<ProfileRow> {
  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (selectError) {
    throw selectError;
  }
  if (existing) {
    return existing;
  }

  // Fallback for users created before the on_auth_user_created trigger existed
  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      full_name: resolveDisplayName(user),
      email: user.email ?? '',
      role: 'MEMBER',
    })
    .select('*')
    .single();

  if (insertError) {
    // Handle race condition if trigger inserted concurrently
    if (insertError.code === '23505') {
      const { data: retryData, error: retryError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (retryError) throw retryError;
      return retryData;
    }
    throw insertError;
  }

  return inserted;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingRole, setIsRefreshingRole] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const hasProfileRef = useRef(false);

  const syncProfileForSession = useCallback(
    async (nextSession: Session | null) => {
      if (!nextSession?.user) {
        setProfile(null);
        setProfileError(null);
        setIsLoading(false);
        return;
      }

      setProfileError(null);
      try {
        const userProfile = await fetchOrCreateProfile(nextSession.user);
        hasProfileRef.current = true;
        setProfile(userProfile);
      } catch (err) {
        hasProfileRef.current = false;
        setProfile(null);
        setProfileError(
          err instanceof Error
            ? err.message
            : 'Could not load profile from Supabase.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!isSupabaseConfigured) {
        if (mounted) {
          setSession(null);
          setProfile(null);
          setIsLoading(false);
        }
        return;
      }

      if (
        Platform.OS === 'web' &&
        typeof window !== 'undefined' &&
        (window.location.search.includes('code=') ||
          window.location.hash.includes('access_token='))
      ) {
        try {
          await completeOAuthFromUrl(window.location.href);
          window.history.replaceState({}, document.title, '/');
        } catch {
          // Unauthenticated state will render AuthScreen
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      const initialSession = data.session ?? null;
      setSession(initialSession);
      await syncProfileForSession(initialSession);
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        if (!hasProfileRef.current) {
          setIsLoading(true);
        }
        void syncProfileForSession(nextSession);
      } else {
        hasProfileRef.current = false;
        setProfile(null);
        setProfileError(null);
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncProfileForSession]);

  const refreshRole = useCallback(async () => {
    if (!session?.user) return;
    setIsRefreshingRole(true);
    setProfileError(null);
    try {
      const updated = await fetchOrCreateProfile(session.user);
      setProfile(updated);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Failed to refresh role.'
      );
    } finally {
      setIsRefreshingRole(false);
    }
  }, [session]);

  const signOut = useCallback(async () => {
    await signOutUser();
    hasProfileRef.current = false;
    setProfile(null);
    setProfileError(null);
  }, []);

  const role: UserRole = profile?.role ?? 'MEMBER';

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        role,
        isLoading,
        isRefreshingRole,
        profileError,
        refreshRole,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
