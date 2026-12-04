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

interface AdminDashboardProps {
  currentUserId: string;
  memberCount: number;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}

export function AdminDashboard({
  currentUserId,
  memberCount,
  transactions,
  loading,
  error,
  onRefresh,
  onApprove,
  onReject,
}: AdminDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  // Pending entries submitted by MEMBER or SUPER_ADMIN (never self)
  const needsYourApproval = transactions.filter(
    (t) =>
      t.status === 'PENDING' &&
      t.user_id !== currentUserId &&
      (t.author?.role === 'MEMBER' || t.author?.role === 'SUPER_ADMIN')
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
          roleLabel="Admin Dashboard"
          badgeColor={Colors.terracottaSoft}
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
          <Text style={Typography.titleLarge}>Needs Your Approval</Text>
          <StatusPillBadge
            text={`${needsYourApproval.length} pending`}
            containerColor={
              needsYourApproval.length === 0
                ? Colors.oliveSoft
                : Colors.terracottaSoft
            }
          />
        </View>

        {needsYourApproval.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              All caught up — no pending member or super-admin entries.
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {needsYourApproval.map((tx) => (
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
          pendingLabel="Awaiting Super Admin"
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
