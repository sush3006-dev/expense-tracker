import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EditorialPillButton,
  EditorialTextField,
  PaperCard,
  StatusPillBadge,
} from './FlatPoolComponents';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { TransactionWithAuthor } from '../types/database';
import { formatRupees } from '../utils/format';

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}

function TransactionBadges({ tx }: { tx: TransactionWithAuthor }) {
  return (
    <View style={styles.badgeGroup}>
      <StatusPillBadge
        text={tx.type === 'CONTRI' ? 'Contri' : 'Expense'}
        containerColor={
          tx.type === 'CONTRI' ? Colors.oliveSoft : Colors.terracottaSoft
        }
      />
      {tx.type === 'EXPENSE' && tx.payment_source && (
        <StatusPillBadge
          text={
            tx.payment_source === 'CONTRI_POOL' ? 'Contri Pool' : 'Own Money'
          }
          containerColor={
            tx.payment_source === 'OWN_MONEY'
              ? Colors.oliveSoft
              : Colors.softSand
          }
        />
      )}
    </View>
  );
}

export function ViewReceiptPill({ receiptUrl }: { receiptUrl: string }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <>
      <Pressable
        onPress={() => setPreviewOpen(true)}
        style={({ pressed }) => [
          styles.receiptPill,
          pressed && { opacity: 0.85 },
        ]}
      >
        <Image
          source={{ uri: receiptUrl }}
          style={styles.receiptMiniThumb}
          resizeMode="cover"
        />
        <Ionicons
          name="image-outline"
          size={14}
          color={Colors.deepEspresso}
        />
        <Text style={styles.receiptPillLabel}>View Receipt</Text>
      </Pressable>

      <Modal
        visible={previewOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewOpen(false)}
      >
        <View
          style={[
            styles.previewBackdrop,
            {
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.previewTopBar}>
            <Pressable
              onPress={() => setPreviewOpen(false)}
              accessibilityLabel="Close receipt preview"
              style={styles.previewCloseBtn}
            >
              <Ionicons name="close" size={22} color={Colors.deepEspresso} />
            </Pressable>
          </View>

          <Pressable
            style={styles.previewImageWrap}
            onPress={() => setPreviewOpen(false)}
          >
            <Image
              source={{ uri: receiptUrl }}
              style={styles.previewFullImage}
              resizeMode="contain"
            />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

export function RequestStatusCard({
  tx,
  pendingLabel = 'Pending',
}: {
  tx: TransactionWithAuthor;
  pendingLabel?: string;
}) {
  const isRejected = tx.status === 'REJECTED';

  return (
    <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceMd}>
      <View style={styles.topRow}>
        <TransactionBadges tx={tx} />
        <StatusPillBadge
          text={isRejected ? 'Rejected' : pendingLabel}
          containerColor={isRejected ? Colors.rustSoft : Colors.softSand}
          contentColor={isRejected ? Colors.rustAccent : Colors.deepEspresso}
        />
      </View>

      <View style={styles.mainRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={Typography.titleSmall}>{tx.note}</Text>
          <Text style={Typography.bodySmall}>
            {formatShortTime(tx.created_at)}
          </Text>
        </View>
        <Text style={[Typography.titleMedium, { fontWeight: '800' }]}>
          {formatRupees(tx.amount)}
        </Text>
      </View>

      {!!tx.receipt_url && (
        <View style={styles.receiptRow}>
          <ViewReceiptPill receiptUrl={tx.receipt_url} />
        </View>
      )}

      {isRejected && !!tx.rejection_reason && (
        <View style={styles.rejectionBox}>
          <Text
            style={[
              Typography.labelSmall,
              { fontWeight: '700', color: Colors.rustAccent },
            ]}
          >
            Rejection Reason
          </Text>
          <Text style={[Typography.bodySmall, { color: Colors.deepEspresso }]}>
            {tx.rejection_reason}
          </Text>
        </View>
      )}
    </PaperCard>
  );
}

interface ApprovalReviewCardProps {
  tx: TransactionWithAuthor;
  busy: boolean;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}

export function ApprovalReviewCard({
  tx,
  busy,
  onApprove,
  onReject,
}: ApprovalReviewCardProps) {
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const authorName =
    tx.author?.full_name?.trim() || tx.author?.email || 'Flatmate';

  const handleConfirmReject = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setLocalError('Please enter a short rejection reason.');
      return;
    }
    setLocalError(null);
    await onReject(tx.id, trimmed);
    setShowRejectInput(false);
    setReason('');
  };

  return (
    <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceLg}>
      <View style={styles.topRow}>
        <TransactionBadges tx={tx} />
        <Text style={Typography.labelSmall}>
          {formatShortTime(tx.created_at)}
        </Text>
      </View>

      <View style={styles.mainRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={Typography.titleMedium}>{tx.note}</Text>
          <Text style={Typography.bodySmall}>By {authorName}</Text>
        </View>
        <Text style={[Typography.titleLarge, { fontWeight: '800' }]}>
          {formatRupees(tx.amount)}
        </Text>
      </View>

      {!!tx.receipt_url && (
        <View style={styles.receiptRow}>
          <ViewReceiptPill receiptUrl={tx.receipt_url} />
        </View>
      )}

      <View style={styles.actionRow}>
        <EditorialPillButton
          text={busy ? 'Saving...' : 'Approve'}
          onPress={() => void onApprove(tx.id)}
          variant="POSITIVE_OLIVE"
          leadingIcon="checkmark"
          compact
          enabled={!busy}
          style={{ flex: 1 }}
        />
        <EditorialPillButton
          text="Reject"
          onPress={() => {
            setLocalError(null);
            setShowRejectInput((prev) => !prev);
          }}
          variant="REJECT_RUST"
          leadingIcon="close"
          compact
          enabled={!busy}
          style={{ flex: 1 }}
        />
      </View>

      {showRejectInput && (
        <View style={styles.rejectForm}>
          <EditorialTextField
            value={reason}
            onChangeText={(txt) => {
              setReason(txt);
              if (localError) setLocalError(null);
            }}
            label="Rejection Reason"
            placeholder="e.g. Missing bill or wrong source"
            editable={!busy}
          />
          {localError && (
            <Text
              style={[
                Typography.bodySmall,
                { color: Colors.rustAccent, fontWeight: '600' },
              ]}
            >
              {localError}
            </Text>
          )}
          <View style={styles.actionRow}>
            <EditorialPillButton
              text="Cancel"
              onPress={() => {
                setShowRejectInput(false);
                setLocalError(null);
              }}
              variant="SECONDARY_CREAM"
              compact
              enabled={!busy}
              style={{ flex: 1 }}
            />
            <EditorialPillButton
              text="Confirm Reject"
              onPress={() => void handleConfirmReject()}
              variant="PRIMARY_TERRACOTTA"
              compact
              enabled={!busy}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      )}
    </PaperCard>
  );
}

export function CollapsibleOwnSubmissions({
  title,
  items,
  pendingLabel,
}: {
  title: string;
  items: TransactionWithAuthor[];
  pendingLabel: string;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={{ gap: Tokens.spaceSm }}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.collapseHeader}
      >
        <View style={styles.collapseLeft}>
          <Text style={Typography.titleSmall}>{title}</Text>
          <StatusPillBadge
            text={String(items.length)}
            containerColor={Colors.softSand}
          />
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={Colors.deepEspresso}
        />
      </Pressable>

      {expanded &&
        (items.length === 0 ? (
          <PaperCard containerColor={Colors.softSand} padding={Tokens.spaceMd}>
            <Text style={Typography.bodySmall}>
              No pending or rejected entries of your own.
            </Text>
          </PaperCard>
        ) : (
          <View style={{ gap: Tokens.spaceSm }}>
            {items.map((tx) => (
              <RequestStatusCard
                key={tx.id}
                tx={tx}
                pendingLabel={pendingLabel}
              />
            ))}
          </View>
        ))}
    </View>
  );
}

export function DashboardHeader({
  title,
  roleLabel,
  badgeColor,
  loading,
}: {
  title: string;
  roleLabel: string;
  badgeColor: string;
  loading?: boolean;
}) {
  return (
    <View style={styles.headerRow}>
      <Text style={Typography.headlineSmall}>{title}</Text>
      <View style={styles.headerRight}>
        {loading && (
          <ActivityIndicator size="small" color={Colors.warmTerracotta} />
        )}
        <StatusPillBadge text={roleLabel} containerColor={badgeColor} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mainRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptRow: {
    marginTop: 10,
    flexDirection: 'row',
  },
  receiptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.softSand,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  receiptMiniThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.deepEspresso,
  },
  receiptPillLabel: {
    ...Typography.labelSmall,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 20, 12, 0.9)',
    paddingHorizontal: Tokens.spaceLg,
  },
  previewTopBar: {
    alignItems: 'flex-end',
    paddingBottom: Tokens.spaceSm,
  },
  previewCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.paperCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImageWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewFullImage: {
    width: '100%',
    height: '100%',
  },
  rejectionBox: {
    marginTop: 10,
    backgroundColor: Colors.rustSoft,
    borderRadius: 12,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    padding: 10,
    gap: 2,
  },
  actionRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 10,
  },
  rejectForm: {
    marginTop: 12,
    gap: 8,
  },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.softSand,
    borderRadius: 14,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  collapseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
