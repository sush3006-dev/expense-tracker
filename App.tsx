import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FlatPoolBottomBar } from './src/components/FlatPoolComponents';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import {
  dismissCycleDue,
  fetchCommunityById,
  reviewJoinRequest,
  rolloverBillingCycle,
  updateCommunityMonthlyContri,
  type RolloverMemberDueInput,
} from './src/lib/community';
import { supabase } from './src/lib/supabase';
import {
  cancelOwnTransaction,
  fetchCommunityData,
  reviewAdminTransaction,
  reviewMemberTransaction,
} from './src/lib/transactions';
import { ApprovalsScreen } from './src/screens/ApprovalsScreen';
import { ApprovedHistoryScreen } from './src/screens/ApprovedHistoryScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { CommunityGateScreen } from './src/screens/CommunityGateScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MemberExpensesScreen } from './src/screens/MemberExpensesScreen';
import { MembersScreen } from './src/screens/MembersScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { QuickAddModal } from './src/screens/QuickAddModal';
import { RolloverModal } from './src/screens/RolloverModal';
import { WaitingApprovalScreen } from './src/screens/WaitingApprovalScreen';
import { Colors, Tokens, Typography } from './src/theme/theme';
import { AppTab } from './src/types/app';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  CommunityRow,
  MemberCycleDueRow,
  TransactionWithAuthor,
  UserRole,
} from './src/types/database';
import { isEffectivelyApproved, isInActiveReviewWindow } from './src/utils/finance';
import { getErrorMessage } from './src/utils/format';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito: require('./assets/fonts/nunito.ttf'),
    DMSans: require('./assets/fonts/dm_sans.ttf'),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={[styles.root, styles.centered]}>
        <StatusBar style="dark" />
        <ActivityIndicator size="small" color={Colors.warmTerracotta} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootRouter() {
  const {
    session,
    profile,
    community,
    membershipStatus,
    role,
    isLoading,
    isRefreshingMembership,
    profileError,
    refreshMembership,
    updateCommunityState,
    signOut,
  } = useAuth();

  if (isLoading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <StatusBar style="dark" />
        <ActivityIndicator size="small" color={Colors.warmTerracotta} />
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (profileError && !profile) {
    return (
      <View style={[styles.root, styles.errorContainer]}>
        <StatusBar style="dark" />
        <Text style={[Typography.titleMedium, { textAlign: 'center' }]}>
          Could not load your profile
        </Text>
        <Text
          style={[
            Typography.bodySmall,
            { textAlign: 'center', color: Colors.rustAccent },
          ]}
        >
          {profileError}
        </Text>
        <Pressable
          onPress={() => void refreshMembership()}
          disabled={isRefreshingMembership}
          style={styles.retryButton}
        >
          {isRefreshingMembership ? (
            <ActivityIndicator size="small" color={Colors.creamWhite} />
          ) : (
            <Text style={styles.retryText}>Retry</Text>
          )}
        </Pressable>
        <Pressable onPress={() => void signOut()} style={styles.secondaryButton}>
          <Text style={styles.secondaryText}>Sign Out</Text>
        </Pressable>
      </View>
    );
  }

  if (membershipStatus === 'PENDING') {
    return <WaitingApprovalScreen />;
  }

  if (membershipStatus !== 'ACTIVE' || !community) {
    return <CommunityGateScreen />;
  }

  return (
    <NavigationShell
      community={community}
      role={role}
      currentUserId={profile?.id ?? session.user.id}
      onCommunityUpdated={updateCommunityState}
    />
  );
}

type ToastTone = 'positive' | 'neutral';

function NavigationShell({
  community,
  role,
  currentUserId,
  onCommunityUpdated,
}: {
  community: CommunityRow;
  role: UserRole;
  currentUserId: string;
  onCommunityUpdated: (next: CommunityRow) => void;
}) {
  const [activeTab, setActiveTab] = useState<AppTab>('HOME');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isViewingAllHistory, setIsViewingAllHistory] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddPreset, setQuickAddPreset] = useState<{
    mode: 'ADD_EXPENSE' | 'ADD_CONTRI';
    amount: string;
  }>({ mode: 'ADD_EXPENSE', amount: '' });
  const [isRolloverOpen, setIsRolloverOpen] = useState(false);

  const [transactions, setTransactions] = useState<TransactionWithAuthor[]>([]);
  const [members, setMembers] = useState<CommunityMemberWithProfile[]>([]);
  const [cycles, setCycles] = useState<BillingCycleRow[]>([]);
  const [dues, setDues] = useState<MemberCycleDueRow[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: ToastTone;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'positive') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadCommunityData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [result, freshCommunity] = await Promise.all([
        fetchCommunityData(community.id),
        fetchCommunityById(community.id),
      ]);
      setTransactions(result.transactions);
      setMembers(result.members);
      setCycles(result.cycles);
      setDues(result.dues);

      setSelectedCycleId((prevId) => {
        if (prevId && result.cycles.some((c) => c.id === prevId)) {
          return prevId;
        }
        return (
          result.cycles.find((c) => c.status === 'ACTIVE')?.id ??
          result.cycles[0]?.id ??
          null
        );
      });

      if (freshCommunity) {
        onCommunityUpdated(freshCommunity);
      }
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Failed to load flat data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [community.id, onCommunityUpdated]);

  useEffect(() => {
    void loadCommunityData();
  }, [loadCommunityData, role]);

  useEffect(() => {
    const channel = supabase
      .channel(`community-sync-${community.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'communities',
          filter: `id=eq.${community.id}`,
        },
        (payload) => {
          const row = payload.new as CommunityRow;
          if (row && row.id === community.id) {
            onCommunityUpdated({
              ...row,
              monthly_contri_amount: Number(row.monthly_contri_amount ?? 0),
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `community_id=eq.${community.id}`,
        },
        () => {
          void loadCommunityData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'community_members',
          filter: `community_id=eq.${community.id}`,
        },
        () => {
          void loadCommunityData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'billing_cycles',
          filter: `community_id=eq.${community.id}`,
        },
        () => {
          void loadCommunityData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'member_cycle_dues',
          filter: `community_id=eq.${community.id}`,
        },
        () => {
          void loadCommunityData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [community.id, loadCommunityData, onCommunityUpdated]);

  const activeCycle = useMemo(
    () => cycles.find((c) => c.status === 'ACTIVE') ?? null,
    [cycles]
  );

  const selectedCycle = useMemo(
    () =>
      cycles.find((c) => c.id === selectedCycleId) ??
      activeCycle ??
      cycles[0] ??
      null,
    [cycles, selectedCycleId, activeCycle]
  );

  const isArchivedCycle = selectedCycle?.status === 'CLOSED';

  const cycleTransactions = useMemo(
    () =>
      selectedCycle
        ? transactions.filter((tx) => tx.cycle_id === selectedCycle.id)
        : transactions,
    [transactions, selectedCycle]
  );

  const currentUserActiveDue = useMemo(() => {
    if (!activeCycle || isArchivedCycle) return null;
    const due = dues.find(
      (d) => d.cycle_id === activeCycle.id && d.user_id === currentUserId
    );
    if (!due || due.is_dismissed || due.due_amount <= 0) return null;

    const nowMs = Date.now();
    const paidContriThisCycle = transactions
      .filter(
        (tx) =>
          tx.cycle_id === activeCycle.id &&
          tx.user_id === currentUserId &&
          tx.type === 'CONTRI' &&
          isEffectivelyApproved(tx, nowMs)
      )
      .reduce((sum, tx) => sum + tx.amount, 0);

    if (paidContriThisCycle >= due.due_amount) return null;
    return due;
  }, [activeCycle, isArchivedCycle, dues, currentUserId, transactions]);

  const handleAcceptJoin = useCallback(
    async (membershipId: string) => {
      setDataError(null);
      try {
        await reviewJoinRequest({ membershipId, decision: 'ACTIVE' });
        await loadCommunityData();
        showToast('Member accepted into flat.', 'positive');
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not accept member.'
        );
      }
    },
    [loadCommunityData, showToast]
  );

  const handleRejectJoin = useCallback(
    async (membershipId: string) => {
      setDataError(null);
      try {
        await reviewJoinRequest({ membershipId, decision: 'REJECTED' });
        await loadCommunityData();
        showToast('Join request declined.', 'neutral');
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not reject request.'
        );
      }
    },
    [loadCommunityData, showToast]
  );

  const handleApproveMemberTx = useCallback(
    async (txId: string) => {
      setDataError(null);
      try {
        await reviewMemberTransaction({
          transactionId: txId,
          decision: 'APPROVED',
          reviewerId: currentUserId,
        });
        await loadCommunityData();
        showToast('Approved! Live totals updated.', 'positive');
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not approve transaction.'
        );
      }
    },
    [currentUserId, loadCommunityData, showToast]
  );

  const handleRejectMemberTx = useCallback(
    async (txId: string, reason: string) => {
      setDataError(null);
      try {
        await reviewMemberTransaction({
          transactionId: txId,
          decision: 'REJECTED',
          rejectionReason: reason,
          reviewerId: currentUserId,
        });
        await loadCommunityData();
        showToast('Request rejected.', 'neutral');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not reject transaction.';
        setDataError(message);
        throw err;
      }
    },
    [currentUserId, loadCommunityData, showToast]
  );

  const handleApproveAdminTx = useCallback(
    async (txId: string) => {
      setDataError(null);
      try {
        await reviewAdminTransaction({
          transactionId: txId,
          decision: 'APPROVED',
          reviewerId: currentUserId,
        });
        await loadCommunityData();
        showToast('Admin entry verified!', 'positive');
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not approve Admin entry.'
        );
      }
    },
    [currentUserId, loadCommunityData, showToast]
  );

  const handleFreezeAdminTx = useCallback(
    async (txId: string, reason: string) => {
      setDataError(null);
      try {
        await reviewAdminTransaction({
          transactionId: txId,
          decision: 'FROZEN',
          freezeReason: reason,
          reviewerId: currentUserId,
        });
        await loadCommunityData();
        showToast('Admin entry frozen for review.', 'neutral');
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not freeze Admin entry.';
        setDataError(message);
        throw err;
      }
    },
    [currentUserId, loadCommunityData, showToast]
  );

  const handleCancelOwnTx = useCallback(
    async (txId: string) => {
      setDataError(null);
      try {
        await cancelOwnTransaction({
          transactionId: txId,
          userId: currentUserId,
        });
        await loadCommunityData();
        showToast('Entry removed.', 'neutral');
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not remove entry.'
        );
      }
    },
    [currentUserId, loadCommunityData, showToast]
  );

  const handleUpdateMonthlyContri = useCallback(
    async (amount: number) => {
      setDataError(null);
      try {
        const updated = await updateCommunityMonthlyContri({
          communityId: community.id,
          amount,
        });
        onCommunityUpdated(updated);
        await loadCommunityData();
        showToast('Monthly Contri updated.', 'positive');
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Could not update Monthly Contri.';
        setDataError(message);
        throw err;
      }
    },
    [community.id, loadCommunityData, onCommunityUpdated, showToast]
  );

  const handleRolloverConfirm = useCallback(
    async (params: {
      nextLabel: string;
      baseContri: number;
      memberDues: RolloverMemberDueInput[];
    }) => {
      setDataError(null);
      try {
        const newCycle = await rolloverBillingCycle({
          communityId: community.id,
          activeCycleId: activeCycle?.id ?? null,
          nextLabel: params.nextLabel,
          baseContri: params.baseContri,
          memberDues: params.memberDues,
        });
        setSelectedCycleId(newCycle.id);
        await loadCommunityData();
        showToast(`Started ${newCycle.label}! Members notified.`, 'positive');
      } catch (err) {
        console.error('[App] Rollover error:', err);
        const message = getErrorMessage(err, 'Could not roll over month.');
        setDataError(message);
        throw err;
      }
    },
    [community.id, activeCycle?.id, loadCommunityData, showToast]
  );

  const handleDismissDue = useCallback(
    async (dueId: string) => {
      setDataError(null);
      try {
        await dismissCycleDue(dueId);
        await loadCommunityData();
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not dismiss notice.'
        );
      }
    },
    [loadCommunityData]
  );

  const handlePayDueContri = useCallback((amount: number) => {
    setQuickAddPreset({
      mode: 'ADD_CONTRI',
      amount: String(Math.round(amount)),
    });
    setIsQuickAddOpen(true);
  }, []);

  const pendingApprovalsCount = useMemo(() => {
    if (role === 'ADMIN') {
      const joinCount = members.filter((m) => m.status === 'PENDING').length;
      const memberTxCount = transactions.filter(
        (t) =>
          t.status === 'PENDING' &&
          t.user_id !== currentUserId &&
          t.author?.role === 'MEMBER'
      ).length;
      const frozenOwnCount = transactions.filter(
        (t) => t.status === 'FROZEN' && t.user_id === currentUserId
      ).length;
      return joinCount + memberTxCount + frozenOwnCount;
    }

    return transactions.filter(
      (t) =>
        t.user_id !== currentUserId &&
        t.author?.role === 'ADMIN' &&
        (isInActiveReviewWindow(t) || t.status === 'FROZEN')
    ).length;
  }, [members, transactions, role, currentUserId]);

  const selectedMember = useMemo(
    () =>
      selectedMemberId
        ? members.find((m) => m.user_id === selectedMemberId) ?? null
        : null,
    [members, selectedMemberId]
  );

  const activeCycleTransactions = useMemo(
    () =>
      activeCycle
        ? transactions.filter((tx) => tx.cycle_id === activeCycle.id)
        : transactions,
    [transactions, activeCycle]
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.centerColumn}>
        {activeTab === 'HOME' && isViewingAllHistory ? (
          <ApprovedHistoryScreen
            communityName={community.name}
            cycleLabel={selectedCycle?.label}
            transactions={cycleTransactions}
            loading={loadingData}
            onRefresh={() => void loadCommunityData()}
            onBack={() => setIsViewingAllHistory(false)}
          />
        ) : activeTab === 'HOME' ? (
          <HomeScreen
            communityName={community.name}
            monthlyContriAmount={community.monthly_contri_amount}
            role={role}
            currentUserId={currentUserId}
            members={members}
            transactions={cycleTransactions}
            cycles={cycles}
            selectedCycle={selectedCycle}
            isArchivedCycle={isArchivedCycle}
            activeDue={currentUserActiveDue}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadCommunityData()}
            onSelectCycle={(cycleId) => setSelectedCycleId(cycleId)}
            onOpenApprovals={() => {
              setSelectedMemberId(null);
              setIsViewingAllHistory(false);
              setActiveTab('APPROVALS');
            }}
            onViewAllHistory={() => setIsViewingAllHistory(true)}
            onUpdateMonthlyContri={handleUpdateMonthlyContri}
            onPayDueContri={handlePayDueContri}
            onDismissDue={handleDismissDue}
            onCancel={handleCancelOwnTx}
          />
        ) : null}
        {activeTab === 'MEMBERS' && selectedMemberId ? (
          <MemberExpensesScreen
            communityId={community.id}
            cycleId={selectedCycle?.id ?? null}
            cycleLabel={selectedCycle?.label}
            userId={selectedMemberId}
            monthlyContriAmount={
              selectedCycle
                ? selectedCycle.base_contri_amount
                : community.monthly_contri_amount
            }
            fallbackMember={selectedMember}
            onBack={() => setSelectedMemberId(null)}
          />
        ) : activeTab === 'MEMBERS' ? (
          <MembersScreen
            role={role}
            inviteCode={community.invite_code}
            members={members}
            transactions={cycleTransactions}
            cycles={cycles}
            selectedCycle={selectedCycle}
            isArchivedCycle={isArchivedCycle}
            currentUserId={currentUserId}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadCommunityData()}
            onSelectCycle={(cycleId) => setSelectedCycleId(cycleId)}
            onOpenRollover={() => setIsRolloverOpen(true)}
            onSelectMember={(memberUserId) =>
              setSelectedMemberId(memberUserId)
            }
          />
        ) : null}
        {activeTab === 'APPROVALS' && (
          <ApprovalsScreen
            communityName={community.name}
            role={role}
            currentUserId={currentUserId}
            members={members}
            transactions={transactions}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadCommunityData()}
            onAcceptJoin={handleAcceptJoin}
            onRejectJoin={handleRejectJoin}
            onApproveMemberTx={handleApproveMemberTx}
            onRejectMemberTx={handleRejectMemberTx}
            onApproveAdminTx={handleApproveAdminTx}
            onFreezeAdminTx={handleFreezeAdminTx}
            onCancelOwnTx={handleCancelOwnTx}
          />
        )}
        {activeTab === 'PROFILE' && <ProfileScreen role={role} />}
      </View>

      {toast && (
        <View pointerEvents="none" style={styles.toastOverlay}>
          <View
            style={[
              styles.toastPill,
              {
                backgroundColor:
                  toast.tone === 'positive'
                    ? Colors.oliveSoft
                    : Colors.softSand,
              },
            ]}
          >
            <Ionicons
              name={
                toast.tone === 'positive'
                  ? 'checkmark-circle'
                  : 'information-circle'
              }
              size={18}
              color={Colors.deepEspresso}
            />
            <Text style={styles.toastText}>{toast.message}</Text>
          </View>
        </View>
      )}

      <FlatPoolBottomBar
        activeTab={activeTab}
        pendingApprovalsCount={pendingApprovalsCount}
        showQuickAdd={!isArchivedCycle}
        onSelectTab={(tab) => {
          setSelectedMemberId(null);
          setIsViewingAllHistory(false);
          setActiveTab(tab);
        }}
        onQuickAddClick={() => {
          setQuickAddPreset({ mode: 'ADD_EXPENSE', amount: '' });
          setIsQuickAddOpen(true);
        }}
      />

      <QuickAddModal
        visible={isQuickAddOpen}
        communityId={community.id}
        cycleId={activeCycle?.id ?? null}
        userId={currentUserId}
        initialMode={quickAddPreset.mode}
        initialAmount={quickAddPreset.amount}
        onDismiss={() => setIsQuickAddOpen(false)}
        onSubmitted={loadCommunityData}
      />

      <RolloverModal
        visible={isRolloverOpen}
        activeCycle={activeCycle}
        defaultBaseContri={community.monthly_contri_amount}
        members={members}
        cycleTransactions={activeCycleTransactions}
        onDismiss={() => setIsRolloverOpen(false)}
        onConfirm={handleRolloverConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  toastOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    alignItems: 'center',
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
  },
  toastText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXxl,
    gap: 12,
  },
  retryButton: {
    width: '100%',
    maxWidth: 260,
    height: 48,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  retryText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
  secondaryButton: {
    width: '100%',
    maxWidth: 260,
    height: 48,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
});
