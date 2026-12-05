import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PaperCard, StatusPillBadge } from '../components/FlatPoolComponents';
import {
  AdminReviewWindowCard,
  ApprovalReviewCard,
  DashboardHeader,
  JoinRequestCard,
  RequestStatusCard,
} from '../components/TransactionCards';
import { Colors, Tokens, Typography } from '../theme/theme';
import type {
  CommunityMemberWithProfile,
  TransactionWithAuthor,
  UserRole,
} from '../types/database';
import { isInActiveReviewWindow } from '../utils/finance';

interface ApprovalsScreenProps {
  communityName: string;
  role: UserRole;
  currentUserId: string;
  members: CommunityMemberWithProfile[];
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onAcceptJoin: (membershipId: string) => Promise<void>;
  onRejectJoin: (membershipId: string) => Promise<void>;
  onApproveMemberTx: (txId: string) => Promise<void>;
  onRejectMemberTx: (txId: string, reason: string) => Promise<void>;
  onApproveAdminTx: (txId: string) => Promise<void>;
  onFreezeAdminTx: (txId: string, reason: string) => Promise<void>;
  onCancelOwnTx: (txId: string) => Promise<void>;
}

export function ApprovalsScreen({
  communityName,
  role,
  currentUserId,
  members,
  transactions,
  loading,
  error,
  onRefresh,
  onAcceptJoin,
  onRejectJoin,
  onApproveMemberTx,
  onRejectMemberTx,
  onApproveAdminTx,
  onFreezeAdminTx,
  onCancelOwnTx,
}: ApprovalsScreenProps) {
  const [joinBusy, setJoinBusy] = useState<{
    id: string;
    action: 'ACCEPT' | 'REJECT';
  } | null>(null);
  const [txBusy, setTxBusy] = useState<{
    id: string;
    action: 'APPROVE' | 'REJECT' | 'FREEZE';
  } | null>(null);
  const [cancelingId, setCancelingId] = useState<string | null>(null);

  const isAdmin = role === 'ADMIN';

  // ADMIN queues
  const pendingJoinRequests = useMemo(
    () => (isAdmin ? members.filter((m) => m.status === 'PENDING') : []),
    [isAdmin, members]
  );

  const pendingMemberTxs = useMemo(
    () =>
      isAdmin
        ? transactions.filter(
            (t) =>
              t.status === 'PENDING' &&
              t.user_id !== currentUserId &&
              t.author?.role === 'MEMBER'
          )
        : [],
    [isAdmin, transactions, currentUserId]
  );

  const myFrozenAdminTxs = useMemo(
    () =>
      isAdmin
        ? transactions.filter(
            (t) => t.status === 'FROZEN' && t.user_id === currentUserId
          )
        : [],
    [isAdmin, transactions, currentUserId]
  );

  // MEMBER queues
  const adminReviewWindowTxs = useMemo(
    () =>
      !isAdmin
        ? transactions.filter(
            (t) =>
              t.user_id !== currentUserId &&
              t.author?.role === 'ADMIN' &&
              isInActiveReviewWindow(t)
          )
        : [],
    [isAdmin, transactions, currentUserId]
  );

  const frozenAdminTxs = useMemo(
    () =>
      !isAdmin
        ? transactions.filter(
            (t) =>
              t.status === 'FROZEN' &&
              t.user_id !== currentUserId &&
              t.author?.role === 'ADMIN'
          )
        : [],
    [isAdmin, transactions, currentUserId]
  );

  const handleAcceptJoin = async (membershipId: string) => {
    setJoinBusy({ id: membershipId, action: 'ACCEPT' });
    try {
      await onAcceptJoin(membershipId);
    } finally {
      setJoinBusy(null);
    }
  };

  const handleRejectJoin = async (membershipId: string) => {
    setJoinBusy({ id: membershipId, action: 'REJECT' });
    try {
      await onRejectJoin(membershipId);
    } finally {
      setJoinBusy(null);
    }
  };

  const handleApproveMember = async (txId: string) => {
    setTxBusy({ id: txId, action: 'APPROVE' });
    try {
      await onApproveMemberTx(txId);
    } finally {
      setTxBusy(null);
    }
  };

  const handleRejectMember = async (txId: string, reason: string) => {
    setTxBusy({ id: txId, action: 'REJECT' });
    try {
      await onRejectMemberTx(txId, reason);
    } finally {
      setTxBusy(null);
    }
  };

  const handleApproveAdmin = async (txId: string) => {
    setTxBusy({ id: txId, action: 'APPROVE' });
    try {
      await onApproveAdminTx(txId);
    } finally {
      setTxBusy(null);
    }
  };

  const handleFreezeAdmin = async (txId: string, reason: string) => {
    setTxBusy({ id: txId, action: 'FREEZE' });
    try {
      await onFreezeAdminTx(txId, reason);
    } finally {
      setTxBusy(null);
    }
  };

  const handleCancelOwn = async (txId: string) => {
    setCancelingId(txId);
    try {
      await onCancelOwnTx(txId);
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            tintColor={Colors.warmTerracotta}
          />
        }
      >
        <DashboardHeader
          title="Approvals"
          subtitle={communityName}
          roleLabel={isAdmin ? 'ADMIN' : 'MEMBER'}
          badgeColor={isAdmin ? Colors.terracottaSoft : Colors.softSand}
          loading={loading}
        />

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        {isAdmin ? (
          <>
            {/* 1. Member Join Requests */}
            <View style={styles.sectionHeader}>
              <Text style={Typography.titleMedium}>Member Join Requests</Text>
              <StatusPillBadge
                text={`${pendingJoinRequests.length}`}
                containerColor={
                  pendingJoinRequests.length === 0
                    ? Colors.oliveSoft
                    : Colors.terracottaSoft
                }
              />
            </View>

            {pendingJoinRequests.length === 0 ? (
              <PaperCard
                containerColor={Colors.lightPeachCream}
                padding={Tokens.spaceMd}
              >
                <Text
                  style={[Typography.bodySmall, { color: Colors.espressoMuted }]}
                >
                  No pending join requests right now.
                </Text>
              </PaperCard>
            ) : (
              <View style={styles.listGap}>
                {pendingJoinRequests.map((m) => (
                  <JoinRequestCard
                    key={m.id}
                    member={m}
                    busyAction={joinBusy?.id === m.id ? joinBusy.action : null}
                    onAccept={handleAcceptJoin}
                    onReject={handleRejectJoin}
                  />
                ))}
              </View>
            )}

            {/* 2. Member Transactions */}
            <View style={styles.sectionHeader}>
              <Text style={Typography.titleMedium}>Member Transactions</Text>
              <StatusPillBadge
                text={`${pendingMemberTxs.length} pending`}
                containerColor={
                  pendingMemberTxs.length === 0
                    ? Colors.oliveSoft
                    : Colors.terracottaSoft
                }
              />
            </View>

            {pendingMemberTxs.length === 0 ? (
              <PaperCard
                containerColor={Colors.lightPeachCream}
                padding={Tokens.spaceXl}
              >
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="checkmark-done"
                      size={22}
                      color={Colors.deepEspresso}
                    />
                  </View>
                  <Text style={Typography.titleSmall}>
                    All caught up! No pending requests.
                  </Text>
                </View>
              </PaperCard>
            ) : (
              <View style={styles.listGap}>
                {pendingMemberTxs.map((tx) => (
                  <ApprovalReviewCard
                    key={tx.id}
                    tx={tx}
                    busyAction={
                      txBusy?.id === tx.id &&
                      (txBusy.action === 'APPROVE' ||
                        txBusy.action === 'REJECT')
                        ? txBusy.action
                        : null
                    }
                    onApprove={handleApproveMember}
                    onReject={handleRejectMember}
                  />
                ))}
              </View>
            )}

            {/* 3. Compact My Frozen Entries */}
            {myFrozenAdminTxs.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={Typography.titleMedium}>My Frozen Entries</Text>
                  <StatusPillBadge
                    text={`${myFrozenAdminTxs.length}`}
                    containerColor={Colors.rustSoft}
                    contentColor={Colors.rustAccent}
                  />
                </View>
                <View style={styles.listGap}>
                  {myFrozenAdminTxs.map((tx) => (
                    <RequestStatusCard
                      key={tx.id}
                      tx={tx}
                      onCancel={handleCancelOwn}
                      canceling={cancelingId === tx.id}
                    />
                  ))}
                </View>
              </>
            )}
          </>
        ) : (
          <>
            {/* 1. Admin Transactions in 24h Review */}
            <View style={styles.sectionHeader}>
              <Text style={Typography.titleMedium}>
                Admin Entries · 24h Review
              </Text>
              <StatusPillBadge
                text={`${adminReviewWindowTxs.length}`}
                containerColor={
                  adminReviewWindowTxs.length === 0
                    ? Colors.oliveSoft
                    : Colors.terracottaSoft
                }
              />
            </View>

            {adminReviewWindowTxs.length === 0 ? (
              <PaperCard
                containerColor={Colors.lightPeachCream}
                padding={Tokens.spaceXl}
              >
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons
                      name="checkmark-done"
                      size={22}
                      color={Colors.deepEspresso}
                    />
                  </View>
                  <Text style={Typography.titleSmall}>
                    No Admin entries in 24h review.
                  </Text>
                  <Text
                    style={[
                      Typography.bodySmall,
                      { textAlign: 'center', color: Colors.espressoMuted },
                    ]}
                  >
                    Admin entries auto-approve after 24 hours unless approved
                    early or frozen by a member.
                  </Text>
                </View>
              </PaperCard>
            ) : (
              <View style={styles.listGap}>
                {adminReviewWindowTxs.map((tx) => (
                  <AdminReviewWindowCard
                    key={tx.id}
                    tx={tx}
                    busyAction={
                      txBusy?.id === tx.id &&
                      (txBusy.action === 'APPROVE' ||
                        txBusy.action === 'FREEZE')
                        ? txBusy.action
                        : null
                    }
                    onApprove={handleApproveAdmin}
                    onFreeze={handleFreezeAdmin}
                  />
                ))}
              </View>
            )}

            {/* 2. Frozen Admin Transactions */}
            <View style={styles.sectionHeader}>
              <Text style={Typography.titleMedium}>
                Frozen Admin Transactions
              </Text>
              <StatusPillBadge
                text={`${frozenAdminTxs.length}`}
                containerColor={
                  frozenAdminTxs.length === 0
                    ? Colors.softSand
                    : Colors.rustSoft
                }
                contentColor={
                  frozenAdminTxs.length === 0
                    ? Colors.deepEspresso
                    : Colors.rustAccent
                }
              />
            </View>

            {frozenAdminTxs.length === 0 ? (
              <PaperCard
                containerColor={Colors.lightPeachCream}
                padding={Tokens.spaceMd}
              >
                <Text
                  style={[Typography.bodySmall, { color: Colors.espressoMuted }]}
                >
                  No frozen Admin transactions.
                </Text>
              </PaperCard>
            ) : (
              <View style={styles.listGap}>
                {frozenAdminTxs.map((tx) => (
                  <AdminReviewWindowCard
                    key={tx.id}
                    tx={tx}
                    busyAction={
                      txBusy?.id === tx.id && txBusy.action === 'APPROVE'
                        ? 'APPROVE'
                        : null
                    }
                    onApprove={handleApproveAdmin}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  content: {
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceLg,
    gap: Tokens.spaceLg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyWrap: {
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.oliveSoft,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listGap: {
    gap: Tokens.spaceMd,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});
