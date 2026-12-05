import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FlatOverviewSection } from '../../components/FlatOverviewSection';
import { PaperCard, StatusPillBadge } from '../../components/FlatPoolComponents';
import { MonthSelectorPill } from '../../components/MonthSelectorPill';
import {
  ContriDueNotificationCard,
  DashboardHeader,
  RequestStatusCard,
} from '../../components/TransactionCards';
import { Colors, Tokens, Typography } from '../../theme/theme';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  MemberCycleDueRow,
  TransactionWithAuthor,
} from '../../types/database';
import { isInActiveReviewWindow } from '../../utils/finance';

interface MemberDashboardProps {
  communityName: string;
  monthlyContriAmount: number;
  currentUserId: string;
  members: CommunityMemberWithProfile[];
  transactions: TransactionWithAuthor[];
  cycles: BillingCycleRow[];
  selectedCycle: BillingCycleRow | null;
  isArchivedCycle: boolean;
  activeDue: MemberCycleDueRow | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSelectCycle: (cycleId: string) => void;
  onOpenApprovals: () => void;
  onViewAllHistory: () => void;
  onPayDueContri: (amount: number) => void;
  onDismissDue: (dueId: string) => Promise<void>;
  onCancel: (txId: string) => Promise<void>;
}

export function MemberDashboard({
  communityName,
  monthlyContriAmount,
  currentUserId,
  members,
  transactions,
  cycles,
  selectedCycle,
  isArchivedCycle,
  activeDue,
  loading,
  error,
  onRefresh,
  onSelectCycle,
  onOpenApprovals,
  onViewAllHistory,
  onPayDueContri,
  onDismissDue,
  onCancel,
}: MemberDashboardProps) {
  const [cancelingId, setCancelingId] = useState<string | null>(null);

  const activeMemberCount = useMemo(
    () => members.filter((m) => m.status === 'ACTIVE').length,
    [members]
  );

  const adminReviewCount = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.user_id !== currentUserId &&
          t.author?.role === 'ADMIN' &&
          (isInActiveReviewWindow(t) || t.status === 'FROZEN')
      ).length,
    [transactions, currentUserId]
  );

  const myRequests = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.user_id === currentUserId &&
          (t.status === 'PENDING' || t.status === 'REJECTED')
      ),
    [transactions, currentUserId]
  );

  const handleCancel = async (txId: string) => {
    setCancelingId(txId);
    try {
      await onCancel(txId);
    } finally {
      setCancelingId(null);
    }
  };

  const reviewBanner =
    !isArchivedCycle && adminReviewCount > 0 ? (
      <Pressable
        onPress={onOpenApprovals}
        style={({ pressed }) => [
          styles.reviewBanner,
          pressed && { opacity: 0.9 },
        ]}
      >
        <View style={styles.reviewBannerLeft}>
          <View style={styles.reviewIconWrap}>
            <Ionicons
              name="time-outline"
              size={18}
              color={Colors.creamWhite}
            />
          </View>
          <Text style={[Typography.labelLarge, styles.reviewBannerText]}>
            {adminReviewCount === 1
              ? '1 Admin entry in 24h review'
              : `${adminReviewCount} Admin entries in 24h review`}
          </Text>
        </View>
        <Ionicons
          name="arrow-forward"
          size={18}
          color={Colors.deepEspresso}
        />
      </Pressable>
    ) : null;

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
          title={communityName}
          subtitle="FlatPool"
          roleLabel="MEMBER"
          badgeColor={Colors.softSand}
          rightSlot={
            <MonthSelectorPill
              cycles={cycles}
              selectedCycle={selectedCycle}
              onSelectCycle={onSelectCycle}
            />
          }
          loading={loading}
        />

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        {!isArchivedCycle && activeDue && selectedCycle && (
          <ContriDueNotificationCard
            cycleLabel={selectedCycle.label}
            due={activeDue}
            onPayContri={onPayDueContri}
            onDismiss={onDismissDue}
          />
        )}

        <FlatOverviewSection
          transactions={transactions}
          memberCount={activeMemberCount}
          monthlyContriAmount={
            selectedCycle ? selectedCycle.base_contri_amount : monthlyContriAmount
          }
          isArchivedCycle={isArchivedCycle}
          cycleLabel={selectedCycle?.label}
          onViewAllHistory={onViewAllHistory}
          middleSlot={reviewBanner}
        />

        <View style={styles.sectionHeader}>
          <Text style={Typography.titleMedium}>My Requests</Text>
          <StatusPillBadge
            text={`${myRequests.length}`}
            containerColor={Colors.softSand}
          />
        </View>

        {myRequests.length === 0 ? (
          <PaperCard
            containerColor={Colors.lightPeachCream}
            padding={Tokens.spaceMd}
          >
            <Text style={[Typography.bodySmall, { color: Colors.espressoMuted }]}>
              No pending or rejected requests.
              {isArchivedCycle
                ? ''
                : ' Tap + below to add an expense or contri.'}
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {myRequests.map((tx) => (
              <RequestStatusCard
                key={tx.id}
                tx={tx}
                pendingLabel="Pending Admin"
                onCancel={
                  !isArchivedCycle && tx.status === 'PENDING'
                    ? handleCancel
                    : undefined
                }
                canceling={cancelingId === tx.id}
              />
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
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.oliveSoft,
    borderRadius: Tokens.cardRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: Tokens.spaceMd,
    paddingVertical: 12,
  },
  reviewBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.oliveSage,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewBannerText: {
    flex: 1,
    fontWeight: '700',
    color: Colors.deepEspresso,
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
