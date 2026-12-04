import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PaperCard, StatusPillBadge } from '../components/FlatPoolComponents';
import {
  ApprovalReviewCard,
  CollapsibleOwnSubmissions,
  DashboardHeader,
} from '../components/TransactionCards';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { TransactionWithAuthor, UserRole } from '../types/database';

interface ApprovalsScreenProps {
  role: UserRole;
  currentUserId: string;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}

export function ApprovalsScreen({
  role,
  currentUserId,
  transactions,
  loading,
  error,
  onRefresh,
  onApprove,
  onReject,
}: ApprovalsScreenProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const isSuperAdmin = role === 'SUPER_ADMIN';

  const pendingQueue = transactions.filter((t) => {
    if (t.status !== 'PENDING' || t.user_id === currentUserId) return false;
    if (isSuperAdmin) {
      return t.author?.role === 'ADMIN';
    }
    return t.author?.role === 'MEMBER' || t.author?.role === 'SUPER_ADMIN';
  });

  const ownSubmissions = transactions.filter(
    (t) =>
      t.user_id === currentUserId &&
      (t.status === 'PENDING' || t.status === 'REJECTED')
  );

  const handleApprove = async (txId: string) => {
    setBusyId(txId);
    try {
      await onApprove(txId);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (txId: string, reason: string) => {
    setBusyId(txId);
    try {
      await onReject(txId, reason);
    } finally {
      setBusyId(null);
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
          title={isSuperAdmin ? 'Admin Approvals' : 'Approvals'}
          roleLabel={isSuperAdmin ? 'Super Admin' : 'Admin'}
          badgeColor={isSuperAdmin ? Colors.oliveSoft : Colors.terracottaSoft}
          loading={loading}
        />

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        <View style={styles.sectionHeader}>
          <Text style={Typography.titleMedium}>
            {isSuperAdmin ? 'Admin Entries to Verify' : 'Needs Your Approval'}
          </Text>
          <StatusPillBadge
            text={`${pendingQueue.length} pending`}
            containerColor={
              pendingQueue.length === 0
                ? Colors.oliveSoft
                : Colors.terracottaSoft
            }
          />
        </View>

        {pendingQueue.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              {isSuperAdmin
                ? 'No pending Admin submissions to verify right now.'
                : 'All caught up — no pending member or super-admin entries.'}
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {pendingQueue.map((tx) => (
              <ApprovalReviewCard
                key={tx.id}
                tx={tx}
                busy={busyId === tx.id}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </View>
        )}

        <CollapsibleOwnSubmissions
          title="My Submissions"
          items={ownSubmissions}
          pendingLabel={isSuperAdmin ? 'Awaiting Admin' : 'Awaiting Super Admin'}
        />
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
  listGap: {
    gap: Tokens.spaceMd,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});

