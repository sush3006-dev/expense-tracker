import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlatOverviewSection } from '../../components/FlatOverviewSection';
import { PaperCard, StatusPillBadge } from '../../components/FlatPoolComponents';
import {
  DashboardHeader,
  RequestStatusCard,
} from '../../components/TransactionCards';
import { Colors, Tokens, Typography } from '../../theme/theme';
import type { TransactionWithAuthor } from '../../types/database';

interface MemberDashboardProps {
  currentUserId: string;
  memberCount: number;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function MemberDashboard({
  currentUserId,
  memberCount,
  transactions,
  loading,
  error,
  onRefresh,
}: MemberDashboardProps) {
  const myRequests = transactions.filter(
    (t) =>
      t.user_id === currentUserId &&
      (t.status === 'PENDING' || t.status === 'REJECTED')
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
          roleLabel="Member Dashboard"
          badgeColor={Colors.softSand}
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
          <Text style={Typography.titleLarge}>My Requests</Text>
          <StatusPillBadge
            text={`${myRequests.length}`}
            containerColor={Colors.softSand}
          />
        </View>

        {myRequests.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              No pending or rejected requests. Tap + below to add an expense or contri.
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {myRequests.map((tx) => (
              <RequestStatusCard key={tx.id} tx={tx} pendingLabel="Pending" />
            ))}
          </View>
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
  listGap: {
    gap: Tokens.spaceSm,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});
