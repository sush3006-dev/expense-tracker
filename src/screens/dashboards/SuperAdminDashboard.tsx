import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlatOverviewSection } from '../../components/FlatOverviewSection';
import { PaperCard, StatusPillBadge } from '../../components/FlatPoolComponents';
import {
  ApprovalReviewCard,
  CollapsibleOwnSubmissions,
  DashboardHeader,
} from '../../components/TransactionCards';
import { Colors, Tokens, Typography } from '../../theme/theme';
import type { TransactionWithAuthor } from '../../types/database';

interface SuperAdminDashboardProps {
  currentUserId: string;
  memberCount: number;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}

export function SuperAdminDashboard({
  currentUserId,
  memberCount,
  transactions,
  loading,
  error,
  onRefresh,
  onApprove,
  onReject,
}: SuperAdminDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  // ONLY pending entries submitted by ADMIN (never self)
  const adminApprovals = transactions.filter(
    (t) =>
      t.status === 'PENDING' &&
      t.user_id !== currentUserId &&
      t.author?.role === 'ADMIN'
  );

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
          title="FlatPool"
          roleLabel="Super Admin Dashboard"
          badgeColor={Colors.oliveSoft}
          loading={loading}
        />

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        <FlatOverviewSection
          transactions={transactions}
          memberCount={memberCount}
        />

        <View style={styles.sectionHeader}>
          <Text style={Typography.titleLarge}>Admin Approvals</Text>
          <StatusPillBadge
            text={`${adminApprovals.length} pending`}
            containerColor={
              adminApprovals.length === 0
                ? Colors.oliveSoft
                : Colors.terracottaSoft
            }
          />
        </View>

        {adminApprovals.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              No pending Admin submissions to verify right now.
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {adminApprovals.map((tx) => (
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
          pendingLabel="Awaiting Admin"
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
