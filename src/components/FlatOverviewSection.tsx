import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PaperCard, StatusPillBadge } from './FlatPoolComponents';
import { formatShortTime, ViewReceiptPill } from './TransactionCards';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { TransactionWithAuthor } from '../types/database';
import { computeFlatFinancialSummary } from '../utils/finance';
import { formatRupees } from '../utils/format';

interface FlatOverviewSectionProps {
  transactions: TransactionWithAuthor[];
  memberCount: number;
}

export function FlatOverviewSection({
  transactions,
  memberCount,
}: FlatOverviewSectionProps) {
  const summary = useMemo(
    () => computeFlatFinancialSummary(transactions, memberCount),
    [transactions, memberCount]
  );

  const approvedHistory = useMemo(
    () => transactions.filter((tx) => tx.status === 'APPROVED'),
    [transactions]
  );

  return (
    <View style={styles.container}>
      {/* Live Pool Summary Card */}
      <PaperCard containerColor={Colors.lightPeachCream}>
        <View style={styles.headerRow}>
          <View>
            <Text style={Typography.titleMedium}>Flat Overview</Text>
            <Text style={Typography.bodySmall}>
              Per Head: {formatRupees(summary.perPersonShare)}
              {memberCount > 0 ? ` · ${memberCount} flatmates` : ''}
            </Text>
          </View>
          <StatusPillBadge
            text="Live Pool"
            containerColor={Colors.oliveSoft}
          />
        </View>

        <View style={{ height: Tokens.spaceMd }} />

        <View style={styles.metricsRow}>
          <OverviewMetricTile
            label="Total Contri Pool"
            value={formatRupees(summary.totalContriPool)}
            backgroundColor={Colors.softSand}
          />
          <OverviewMetricTile
            label="Total Spent"
            value={formatRupees(summary.totalSpent)}
            subtitle={`Pool ${formatRupees(summary.poolSpent)} · Own ${formatRupees(summary.ownMoneySpent)}`}
            backgroundColor={Colors.softSand}
            valueColor={Colors.warmTerracotta}
          />
        </View>

        <View style={{ height: Tokens.spaceSm }} />

        <OverviewMetricTile
          label="Net Balance (Pool Left)"
          value={formatRupees(summary.netBalance)}
          backgroundColor={
            summary.netBalance >= 0 ? Colors.oliveSoft : Colors.rustSoft
          }
          valueColor={
            summary.netBalance >= 0 ? Colors.deepEspresso : Colors.rustAccent
          }
        />
      </PaperCard>

      {/* Live Approved History Feed */}
      <View style={styles.historyHeader}>
        <Text style={Typography.titleLarge}>Approved History</Text>
        <StatusPillBadge
          text={`${approvedHistory.length} entries`}
          containerColor={Colors.softSand}
        />
      </View>

      {approvedHistory.length === 0 ? (
        <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceMd}>
          <View style={styles.emptyBox}>
            <Ionicons
              name="receipt-outline"
              size={22}
              color={Colors.espressoMuted}
            />
            <Text style={[Typography.bodySmall, { flex: 1 }]}>
              No approved entries yet. Approved Contri and Expenses appear here.
            </Text>
          </View>
        </PaperCard>
      ) : (
        <View style={styles.historyList}>
          {approvedHistory.map((tx) => (
            <ApprovedHistoryRow key={tx.id} tx={tx} />
          ))}
        </View>
      )}
    </View>
  );
}

function OverviewMetricTile({
  label,
  value,
  subtitle,
  backgroundColor,
  valueColor = Colors.deepEspresso,
}: {
  label: string;
  value: string;
  subtitle?: string;
  backgroundColor: string;
  valueColor?: string;
}) {
  return (
    <View style={[styles.metricTile, { backgroundColor }]}>
      <Text style={Typography.labelSmall}>{label}</Text>
      <Text
        numberOfLines={1}
        style={[
          Typography.titleLarge,
          { fontWeight: '800', color: valueColor },
        ]}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text numberOfLines={1} style={styles.metricSub}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

function ApprovedHistoryRow({ tx }: { tx: TransactionWithAuthor }) {
  const isContri = tx.type === 'CONTRI';
  const authorName =
    tx.author?.full_name?.trim() || tx.author?.email || 'Flatmate';

  const sourceLabel = isContri
    ? 'Contri'
    : tx.payment_source === 'OWN_MONEY'
    ? 'Own'
    : 'Pool';

  const sourceBg = isContri
    ? Colors.oliveSage
    : tx.payment_source === 'OWN_MONEY'
    ? Colors.oliveSoft
    : Colors.terracottaSoft;

  const sourceFg = isContri ? Colors.lightPeachCream : Colors.deepEspresso;

  const amountLabel = `${isContri ? '+' : '-'}${formatRupees(tx.amount)}`;

  return (
    <PaperCard
      containerColor={Colors.lightPeachCream}
      cornerRadius={14}
      paddingHorizontal={14}
      paddingVertical={12}
    >
      <View style={styles.entryTopRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={2} style={Typography.titleSmall}>
            {tx.note}
          </Text>
          <Text numberOfLines={1} style={Typography.bodySmall}>
            {authorName} · {formatShortTime(tx.created_at)}
          </Text>
        </View>

        <View style={styles.entryAmountCol}>
          <Text
            style={[
              Typography.titleMedium,
              {
                fontWeight: '800',
                color: isContri ? Colors.oliveSage : Colors.deepEspresso,
              },
            ]}
          >
            {amountLabel}
          </Text>
          <StatusPillBadge
            text={sourceLabel}
            containerColor={sourceBg}
            contentColor={sourceFg}
          />
        </View>
      </View>

      {!!tx.receipt_url && (
        <View style={styles.receiptWrap}>
          <ViewReceiptPill receiptUrl={tx.receipt_url} />
        </View>
      )}
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Tokens.spaceMd,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricsRow: {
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
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyList: {
    gap: Tokens.spaceSm,
  },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  entryAmountCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  receiptWrap: {
    marginTop: 8,
    flexDirection: 'row',
  },
});
