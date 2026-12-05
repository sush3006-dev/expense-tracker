import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PaperCard, StatusPillBadge } from '../components/FlatPoolComponents';
import { formatTimestamp, ViewReceiptPill } from '../components/TransactionCards';
import {
  fetchMemberOwnMoneyDetails,
  type MemberOwnMoneyDetails,
} from '../lib/transactions';
import { Colors, Tokens, Typography } from '../theme/theme';
import type {
  CommunityMemberWithProfile,
  TransactionWithAuthor,
} from '../types/database';
import { isAutoApprovedAfter24h } from '../utils/finance';
import { formatRupees, getErrorMessage } from '../utils/format';

interface MemberExpensesScreenProps {
  communityId: string;
  cycleId: string | null;
  cycleLabel?: string;
  userId: string;
  monthlyContriAmount: number;
  fallbackMember?: CommunityMemberWithProfile | null;
  onBack: () => void;
}

export function MemberExpensesScreen({
  communityId,
  cycleId,
  cycleLabel,
  userId,
  monthlyContriAmount,
  fallbackMember = null,
  onBack,
}: MemberExpensesScreenProps) {
  const [details, setDetails] = useState<MemberOwnMoneyDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchMemberOwnMoneyDetails({
        communityId,
        cycleId,
        userId,
      });
      setDetails(result);
    } catch (err) {
      console.error('[MemberExpensesScreen] Failed to load details:', err);
      setError(
        getErrorMessage(err, 'Could not load member expense details.')
      );
    } finally {
      setLoading(false);
    }
  }, [communityId, cycleId, userId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails, monthlyContriAmount]);

  const member = details?.member ?? fallbackMember;
  const memberName =
    member?.profile?.full_name?.trim() ||
    member?.profile?.email ||
    'Flatmate';
  const memberRole = member?.role ?? 'MEMBER';

  const totalOwnMoneySpent = details?.totalOwnMoneySpent ?? 0;
  const memberDue = details?.memberDue ?? null;
  const targetContri =
    memberDue != null
      ? memberDue.due_amount
      : details?.cycleBaseContriAmount ?? monthlyContriAmount;
  const approvedContriAmount = details?.approvedContriAmount ?? 0;

  const netMeta = useMemo(() => {
    const netBalance = totalOwnMoneySpent - targetContri;
    const roundedNet = Math.round(netBalance);

    if (roundedNet > 0) {
      return {
        label: 'Gets Back from Pool',
        valueText: `+${formatRupees(roundedNet)}`,
        bg: Colors.oliveSoft,
        fg: '#4B5B2A',
      };
    }
    if (roundedNet < 0) {
      return {
        label: 'Remaining Contri to Pay',
        valueText: formatRupees(Math.abs(roundedNet)),
        bg: Colors.rustSoft,
        fg: Colors.rustAccent,
      };
    }
    return {
      label: 'Settled',
      valueText: formatRupees(0),
      bg: Colors.softSand,
      fg: Colors.deepEspresso,
    };
  }, [totalOwnMoneySpent, targetContri]);

  const ownMoneyList = useMemo(
    () => details?.ownMoneyTransactions ?? [],
    [details]
  );

  const headerElement = useMemo(
    () => (
      <View style={styles.headerContent}>
        <View style={styles.topBar}>
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.backBtn,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={Colors.deepEspresso}
            />
            <Text style={styles.backText}>Back</Text>
          </Pressable>

          {loading && (
            <ActivityIndicator size="small" color={Colors.warmTerracotta} />
          )}
        </View>

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        <PaperCard containerColor={Colors.lightPeachCream}>
          <View style={styles.memberHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={Typography.headlineSmall}>{memberName}</Text>
              <Text style={Typography.bodySmall}>
                Own-Money Expense Summary
                {cycleLabel ? ` · ${cycleLabel}` : ''}
              </Text>
            </View>
            <StatusPillBadge
              text={memberRole}
              containerColor={
                memberRole === 'ADMIN'
                  ? Colors.terracottaSoft
                  : Colors.softSand
              }
            />
          </View>

          <View style={styles.metricsRow}>
            <View
              style={[styles.metricTile, { backgroundColor: Colors.softSand }]}
            >
              <Text style={Typography.labelSmall}>Total Own-Money Spent</Text>
              <Text
                numberOfLines={1}
                style={[
                  Typography.titleLarge,
                  { fontWeight: '800', color: Colors.warmTerracotta },
                ]}
              >
                {formatRupees(totalOwnMoneySpent)}
              </Text>
            </View>

            <View
              style={[styles.metricTile, { backgroundColor: Colors.softSand }]}
            >
              <Text style={Typography.labelSmall}>
                {memberDue ? 'Cycle Contri Due' : 'Monthly Contri (Per Person)'}
              </Text>
              <Text
                numberOfLines={1}
                style={[Typography.titleLarge, { fontWeight: '800' }]}
              >
                {formatRupees(targetContri)}
              </Text>
              {memberDue && memberDue.previous_own_spent > 0 ? (
                <Text numberOfLines={1} style={styles.metricSub}>
                  {formatRupees(memberDue.base_contri)} −{' '}
                  {formatRupees(memberDue.previous_own_spent)} prev
                </Text>
              ) : approvedContriAmount > 0 ? (
                <Text numberOfLines={1} style={styles.metricSub}>
                  Direct Contri Paid: {formatRupees(approvedContriAmount)}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={[styles.netTile, { backgroundColor: netMeta.bg }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={Typography.labelSmall}>Net Balance</Text>
              <Text
                style={[
                  Typography.titleSmall,
                  { fontWeight: '700', color: netMeta.fg },
                ]}
              >
                {netMeta.label}
              </Text>
            </View>
            <Text
              style={[
                Typography.headlineSmall,
                { fontWeight: '800', color: netMeta.fg },
              ]}
            >
              {netMeta.valueText}
            </Text>
          </View>
        </PaperCard>

        <View style={styles.listHeader}>
          <Text style={Typography.titleLarge}>Own-Money Expenses</Text>
          <StatusPillBadge
            text={`${ownMoneyList.length} entries`}
            containerColor={Colors.softSand}
          />
        </View>
      </View>
    ),
    [
      onBack,
      loading,
      error,
      memberName,
      cycleLabel,
      memberRole,
      totalOwnMoneySpent,
      memberDue,
      targetContri,
      approvedContriAmount,
      netMeta,
      ownMoneyList.length,
    ]
  );

  const renderItem = useCallback(
    ({ item }: { item: TransactionWithAuthor }) => (
      <OwnMoneyTransactionCard tx={item} />
    ),
    []
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <FlatList
        data={ownMoneyList}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={headerElement}
        ItemSeparatorComponent={() => (
          <View style={{ height: Tokens.spaceSm }} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void loadDetails()}
            tintColor={Colors.warmTerracotta}
          />
        }
        ListEmptyComponent={
          loading && !details ? (
            <PaperCard
              containerColor={Colors.lightPeachCream}
              padding={Tokens.spaceXl}
            >
              <View style={styles.emptyWrap}>
                <ActivityIndicator
                  size="small"
                  color={Colors.warmTerracotta}
                />
                <Text style={Typography.bodySmall}>Loading expenses...</Text>
              </View>
            </PaperCard>
          ) : (
            <PaperCard
              containerColor={Colors.lightPeachCream}
              padding={Tokens.spaceXl}
            >
              <View style={styles.emptyWrap}>
                <Ionicons
                  name="wallet-outline"
                  size={24}
                  color={Colors.espressoMuted}
                />
                <Text style={Typography.titleSmall}>
                  No own-money expenses yet.
                </Text>
              </View>
            </PaperCard>
          )
        }
      />
    </SafeAreaView>
  );
}

const OwnMoneyTransactionCard = React.memo(function OwnMoneyTransactionCard({
  tx,
}: {
  tx: TransactionWithAuthor;
}) {
  const isAutoApproved = isAutoApprovedAfter24h(tx);
  const reviewerName =
    tx.reviewer?.full_name?.trim() || tx.reviewer?.email || null;
  const badgeText = isAutoApproved
    ? 'Auto-Approved (24h)'
    : reviewerName
    ? `Verified by ${reviewerName}`
    : 'Verified';

  return (
    <PaperCard
      containerColor={Colors.lightPeachCream}
      cornerRadius={14}
      paddingHorizontal={14}
      paddingVertical={12}
    >
      <View style={styles.txTopRow}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={Typography.titleSmall}>{tx.note}</Text>
          <Text style={Typography.labelSmall}>
            {formatTimestamp(tx.created_at)}
          </Text>
        </View>
        <Text style={[Typography.titleLarge, { fontWeight: '800' }]}>
          {formatRupees(tx.amount)}
        </Text>
      </View>

      <View style={styles.txFooterRow}>
        <StatusPillBadge
          text={badgeText}
          containerColor={isAutoApproved ? Colors.softSand : Colors.oliveSoft}
          outlined={false}
        />
        {!!tx.receipt_url && <ViewReceiptPill receiptUrl={tx.receipt_url} />}
      </View>
    </PaperCard>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  listContent: {
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceLg,
    paddingBottom: Tokens.spaceXxl,
  },
  headerContent: {
    gap: Tokens.spaceLg,
    marginBottom: Tokens.spaceMd,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.lightPeachCream,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  backText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricsRow: {
    marginTop: Tokens.spaceMd,
    flexDirection: 'row',
    gap: Tokens.spaceSm,
  },
  metricTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  metricSub: {
    ...Typography.labelSmall,
    fontSize: 10,
    color: Colors.espressoMuted,
  },
  netTile: {
    marginTop: Tokens.spaceSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 14,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyWrap: {
    alignItems: 'center',
    gap: 8,
  },
  txTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  txFooterRow: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});
