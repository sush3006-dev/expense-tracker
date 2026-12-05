import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  EditorialPillButton,
  EditorialTextField,
  PaperCard,
  StatusPillBadge,
} from './FlatPoolComponents';
import { formatShortTime, ViewReceiptPill } from './TransactionCards';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { TransactionWithAuthor } from '../types/database';
import {
  computeFlatFinancialSummary,
  isAutoApprovedAfter24h,
  isEffectivelyApproved,
} from '../utils/finance';
import {
  formatRupees,
  getErrorMessage,
  validatePositiveAmount,
} from '../utils/format';

interface FlatOverviewSectionProps {
  transactions: TransactionWithAuthor[];
  memberCount: number;
  monthlyContriAmount: number;
  isAdmin?: boolean;
  isArchivedCycle?: boolean;
  cycleLabel?: string;
  onUpdateMonthlyContri?: (amount: number) => Promise<void>;
  onViewAllHistory?: () => void;
  middleSlot?: React.ReactNode;
}

export function FlatOverviewSection({
  transactions,
  memberCount,
  monthlyContriAmount,
  isAdmin = false,
  isArchivedCycle = false,
  cycleLabel,
  onUpdateMonthlyContri,
  onViewAllHistory,
  middleSlot,
}: FlatOverviewSectionProps) {
  const nowMs = Date.now();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const summary = useMemo(
    () => computeFlatFinancialSummary(transactions, memberCount, nowMs),
    [transactions, memberCount, nowMs]
  );

  const approvedHistory = useMemo(
    () => transactions.filter((tx) => isEffectivelyApproved(tx, nowMs)),
    [transactions, nowMs]
  );

  const recentApproved = useMemo(
    () => approvedHistory.slice(0, 3),
    [approvedHistory]
  );

  const openEditModal = () => {
    setEditError(null);
    setAmountInput(
      monthlyContriAmount > 0 ? String(Math.round(monthlyContriAmount)) : ''
    );
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    if (saving) return;
    setEditModalOpen(false);
    setEditError(null);
  };

  const handleSave = async () => {
    if (!onUpdateMonthlyContri || saving) return;
    const check = validatePositiveAmount(amountInput);
    if (check.error || check.value === null) {
      setEditError(
        check.error ?? 'Please enter a valid amount greater than ₹0.'
      );
      return;
    }

    setEditError(null);
    setSaving(true);
    try {
      await onUpdateMonthlyContri(check.value);
      setEditModalOpen(false);
    } catch (err) {
      console.error('[FlatOverviewSection] Monthly contri save failed:', err);
      setEditError(
        getErrorMessage(err, 'Could not update Monthly Contri.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Live Pool Summary Card */}
      <PaperCard containerColor={Colors.lightPeachCream}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={Typography.titleMedium}>Flat Overview</Text>
            {!!cycleLabel && (
              <Text style={Typography.labelSmall}>{cycleLabel}</Text>
            )}
          </View>
          <StatusPillBadge
            text={isArchivedCycle ? 'Archived (Read-Only)' : 'Live Pool'}
            containerColor={isArchivedCycle ? Colors.softSand : Colors.oliveSoft}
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

        <View style={{ height: Tokens.spaceSm }} />

        <View style={styles.contriTargetTile}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={Typography.labelSmall}>
              Monthly Contri (Per Person)
            </Text>
            <Text style={[Typography.titleMedium, { fontWeight: '800' }]}>
              {monthlyContriAmount > 0
                ? `${formatRupees(monthlyContriAmount)} / person`
                : 'Not set'}
            </Text>
            {monthlyContriAmount > 0 && memberCount > 0 ? (
              <Text numberOfLines={1} style={styles.metricSub}>
                Total Expected: {formatRupees(monthlyContriAmount * memberCount)}{' '}
                for {memberCount} {memberCount === 1 ? 'member' : 'members'}
              </Text>
            ) : null}
          </View>

          {isAdmin && !isArchivedCycle && onUpdateMonthlyContri && (
            <Pressable
              onPress={openEditModal}
              style={({ pressed }) => [
                styles.editPillBtn,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons
                name="pencil-outline"
                size={14}
                color={Colors.deepEspresso}
              />
              <Text style={styles.editPillText}>Edit</Text>
            </Pressable>
          )}
        </View>
      </PaperCard>

      {middleSlot}

      {/* Live Approved History Feed (3 most recent) */}
      <View style={styles.historyHeader}>
        <Text style={Typography.titleLarge}>Approved History</Text>
        {approvedHistory.length > 3 && onViewAllHistory ? (
          <Pressable
            onPress={onViewAllHistory}
            style={({ pressed }) => [
              styles.viewAllPill,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={styles.viewAllText}>
              View All ({approvedHistory.length})
            </Text>
            <Ionicons
              name="arrow-forward"
              size={14}
              color={Colors.deepEspresso}
            />
          </Pressable>
        ) : (
          <StatusPillBadge
            text={`${approvedHistory.length} entries`}
            containerColor={Colors.softSand}
          />
        )}
      </View>

      {recentApproved.length === 0 ? (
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
          {recentApproved.map((tx) => (
            <ApprovedHistoryRow key={tx.id} tx={tx} />
          ))}
        </View>
      )}

      {/* Admin Edit Monthly Contri Modal */}
      <Modal
        visible={editModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeEditModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={Typography.titleMedium}>
                Set Monthly Contri (Per Person)
              </Text>
              <Pressable
                onPress={closeEditModal}
                disabled={saving}
                style={styles.modalCloseBtn}
                accessibilityLabel="Close monthly contri editor"
              >
                <Ionicons name="close" size={18} color={Colors.deepEspresso} />
              </Pressable>
            </View>

            <Text style={[Typography.bodySmall, { color: Colors.espressoMuted }]}>
              Amount each flatmate contributes per month.
            </Text>

            <EditorialTextField
              value={amountInput}
              onChangeText={(txt) => {
                setAmountInput(txt.replace(/[^0-9.]/g, '').slice(0, 10));
                if (editError) setEditError(null);
              }}
              label="Monthly Contri Per Person (₹)"
              placeholder="0"
              leadingText="₹ "
              keyboardType="decimal-pad"
              editable={!saving}
              returnKeyType="done"
              onSubmitEditing={() => void handleSave()}
            />

            {editError && (
              <Text
                style={[
                  Typography.bodySmall,
                  { color: Colors.rustAccent, fontWeight: '600' },
                ]}
              >
                {editError}
              </Text>
            )}

            <View style={styles.modalActions}>
              <EditorialPillButton
                text="Cancel"
                onPress={closeEditModal}
                variant="SECONDARY_CREAM"
                compact
                enabled={!saving}
                style={{ flex: 1 }}
              />
              <EditorialPillButton
                text={saving ? 'Saving...' : 'Save'}
                onPress={() => void handleSave()}
                variant="PRIMARY_TERRACOTTA"
                compact
                loading={saving}
                enabled={!saving}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

export const ApprovedHistoryRow = React.memo(function ApprovedHistoryRow({
  tx,
}: {
  tx: TransactionWithAuthor;
}) {
  const isContri = tx.type === 'CONTRI';
  const authorName =
    tx.author?.full_name?.trim() || tx.author?.email || 'Flatmate';
  const isAutoApproved = isAutoApprovedAfter24h(tx);
  const reviewerName =
    tx.reviewer?.full_name?.trim() || tx.reviewer?.email || null;

  const verificationLabel = isAutoApproved
    ? 'Auto-Approved (24h)'
    : reviewerName
    ? `Verified by ${reviewerName}`
    : 'Verified';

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

      <View style={styles.entryMetaRow}>
        <StatusPillBadge
          text={verificationLabel}
          containerColor={isAutoApproved ? Colors.softSand : Colors.oliveSoft}
          outlined={false}
        />
        {!!tx.receipt_url && <ViewReceiptPill receiptUrl={tx.receipt_url} />}
      </View>
    </PaperCard>
  );
});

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
  contriTargetTile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.softSand,
    borderRadius: 14,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.lightPeachCream,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editPillText: {
    ...Typography.labelSmall,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  viewAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.softSand,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  viewAllText: {
    ...Typography.labelSmall,
    fontWeight: '700',
    color: Colors.deepEspresso,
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
  entryMetaRow: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 53, 37, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.paperCream,
    borderRadius: Tokens.cardRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    padding: Tokens.spaceLg,
    gap: Tokens.spaceMd,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.softSand,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
});
