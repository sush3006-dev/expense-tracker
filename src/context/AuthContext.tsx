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
import { fetchCurrentUserMembership } from '../lib/community';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CommunityMembershipWithCommunity,
  CommunityRow,
  MembershipStatus,
  ProfileRow,
  UserRole,
} from '../types/database';

const PROFILE_COLUMNS = 'id, full_name, email, created_at';

interface AuthContextValue {
  session: Session | null;
  profile: ProfileRow | null;
  membership: CommunityMembershipWithCommunity | null;
  community: CommunityRow | null;
  membershipStatus: MembershipStatus | null;
  role: UserRole;
  isLoading: boolean;
  isRefreshingMembership: boolean;
  profileError: string | null;
  refreshMembership: () => Promise<void>;
  setMembershipState: (
    next: CommunityMembershipWithCommunity | null
  ) => void;
  updateCommunityState: (nextCommunity: CommunityRow) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  if (typeof err === 'string' && err.trim().length > 0) {
    return err;
  }
  return 'Unknown Supabase error.';
}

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
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle();

  if (selectError) {
    console.error('[AuthContext] Error fetching profile:', selectError);
    throw selectError;
  }
  if (existing) {
    return existing;
  }

  const { data: upserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        full_name: resolveDisplayName(user),
        email: user.email ?? '',
      },
      { onConflict: 'id' }
    )
    .select(PROFILE_COLUMNS)
    .maybeSingle();

  if (upsertError) {
    console.error('[AuthContext] Error upserting profile:', upsertError);
    throw upsertError;
  }
  if (!upserted) {
    throw new Error('Profile upsert returned no row for the logged-in user.');
  }

  return upserted;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [membership, setMembership] =
    useState<CommunityMembershipWithCommunity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingMembership, setIsRefreshingMembership] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const hasProfileRef = useRef(false);

  const syncUserAndCommunity = useCallback(
    async (nextSession: Session | null) => {
      if (!nextSession?.user) {
        setProfile(null);
        setMembership(null);
        setProfileError(null);
        setIsLoading(false);
        return;
      }

      setProfileError(null);
      try {
        const userProfile = await fetchOrCreateProfile(nextSession.user);
        const userMembership = await fetchCurrentUserMembership(
          nextSession.user.id
        );
        hasProfileRef.current = true;
        setProfile(userProfile);
        setMembership(userMembership);
      } catch (err) {
        console.error('[AuthContext] syncUserAndCommunity failed:', err);
        hasProfileRef.current = false;
        setProfile(null);
        setMembership(null);
        setProfileError(extractErrorMessage(err));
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
          setMembership(null);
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
        } catch (err) {
          console.error('[AuthContext] OAuth callback error:', err);
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      const initialSession = data.session ?? null;
      setSession(initialSession);
      await syncUserAndCommunity(initialSession);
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
        void syncUserAndCommunity(nextSession);
      } else {
        hasProfileRef.current = false;
        setProfile(null);
        setMembership(null);
        setProfileError(null);
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncUserAndCommunity]);

  const refreshMembership = useCallback(async () => {
    if (!session?.user) return;
    setIsRefreshingMembership(true);
    setProfileError(null);
    try {
      const [updatedProfile, updatedMembership] = await Promise.all([
        fetchOrCreateProfile(session.user),
        fetchCurrentUserMembership(session.user.id),
      ]);
      setProfile(updatedProfile);
      setMembership(updatedMembership);
    } catch (err) {
      console.error('[AuthContext] refreshMembership failed:', err);
      setProfileError(extractErrorMessage(err));
    } finally {
      setIsRefreshingMembership(false);
    }
  }, [session]);

  const updateCommunityState = useCallback((nextCommunity: CommunityRow) => {
    setMembership((prev) =>
      prev ? { ...prev, community: nextCommunity } : prev
    );
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    hasProfileRef.current = false;
    setProfile(null);
    setMembership(null);
    setProfileError(null);
  }, []);

  const role: UserRole = membership?.role ?? 'MEMBER';
  const community = membership?.community ?? null;
  const membershipStatus: MembershipStatus | null = membership?.status ?? null;

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        membership,
        community,
        membershipStatus,
        role,
        isLoading,
        isRefreshingMembership,
        profileError,
        refreshMembership,
        setMembershipState: setMembership,
        updateCommunityState,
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
