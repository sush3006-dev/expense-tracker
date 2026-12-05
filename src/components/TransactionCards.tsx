import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import type {
  CommunityMemberWithProfile,
  MemberCycleDueRow,
  TransactionWithAuthor,
} from '../types/database';
import { formatRemainingReviewTime } from '../utils/finance';
import { formatRupees } from '../utils/format';

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
  });
  const timePart = d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

function TransactionBadges({
  tx,
  rawLabels = false,
}: {
  tx: TransactionWithAuthor;
  rawLabels?: boolean;
}) {
  return (
    <View style={styles.badgeGroup}>
      <StatusPillBadge
        text={
          rawLabels
            ? tx.type
            : tx.type === 'CONTRI'
            ? 'Contri'
            : 'Expense'
        }
        containerColor={
          tx.type === 'CONTRI' ? Colors.oliveSoft : Colors.terracottaSoft
        }
      />
      {tx.type === 'EXPENSE' && tx.payment_source && (
        <StatusPillBadge
          text={
            rawLabels
              ? tx.payment_source
              : tx.payment_source === 'CONTRI_POOL'
              ? 'Contri Pool'
              : 'Own Money'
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
  pendingLabel = 'Pending Admin',
  onCancel,
  canceling = false,
}: {
  tx: TransactionWithAuthor;
  pendingLabel?: string;
  onCancel?: (txId: string) => Promise<void>;
  canceling?: boolean;
}) {
  const isRejected = tx.status === 'REJECTED';
  const isFrozen = tx.status === 'FROZEN';
  const isReviewWindow = tx.status === 'REVIEW_WINDOW';
  const canCancel =
    (tx.status === 'PENDING' || tx.status === 'FROZEN') && Boolean(onCancel);

  const statusText = isRejected
    ? 'Rejected'
    : isFrozen
    ? 'Frozen by Member'
    : isReviewWindow
    ? formatRemainingReviewTime(tx.auto_approve_at)
    : pendingLabel;

  const statusBg = isRejected || isFrozen ? Colors.rustSoft : Colors.softSand;
  const statusFg =
    isRejected || isFrozen ? Colors.rustAccent : Colors.deepEspresso;

  return (
    <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceMd}>
      <View style={styles.topRow}>
        <TransactionBadges tx={tx} />
        <StatusPillBadge
          text={statusText}
          containerColor={statusBg}
          contentColor={statusFg}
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

      {(!!tx.receipt_url || canCancel) && (
        <View style={styles.cardFooterRow}>
          <View style={styles.footerLeft}>
            {!!tx.receipt_url && <ViewReceiptPill receiptUrl={tx.receipt_url} />}
          </View>
          {canCancel && (
            <Pressable
              onPress={() => {
                if (onCancel && !canceling) void onCancel(tx.id);
              }}
              disabled={canceling}
              style={({ pressed }) => [
                styles.cancelMiniBtn,
                pressed && !canceling && { opacity: 0.85 },
                canceling && { opacity: 0.65 },
              ]}
            >
              {canceling ? (
                <ActivityIndicator size="small" color={Colors.rustAccent} />
              ) : (
                <>
                  <Ionicons
                    name="trash-outline"
                    size={13}
                    color={Colors.rustAccent}
                  />
                  <Text style={styles.cancelMiniText}>
                    {isFrozen ? 'Delete' : 'Cancel'}
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      )}

      {isFrozen && !!tx.freeze_reason && (
        <View style={styles.rejectionBox}>
          <Text
            style={[
              Typography.labelSmall,
              { fontWeight: '700', color: Colors.rustAccent },
            ]}
          >
            Freeze Reason
          </Text>
          <Text style={[Typography.bodySmall, { color: Colors.deepEspresso }]}>
            {tx.freeze_reason}
          </Text>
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

/**
 * Admin reviewing a Member's PENDING transaction (Approve or Reject with 1-line reason).
 */
export function ApprovalReviewCard({
  tx,
  busyAction,
  onApprove,
  onReject,
}: {
  tx: TransactionWithAuthor;
  busyAction: 'APPROVE' | 'REJECT' | null;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}) {
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isBusy = busyAction !== null;
  const authorName =
    tx.author?.full_name?.trim() || tx.author?.email || 'Flatmate';
  const authorRole = tx.author?.role ?? 'MEMBER';

  const openRejectModal = () => {
    setLocalError(null);
    setReason('');
    setRejectModalOpen(true);
  };

  const closeRejectModal = () => {
    if (busyAction === 'REJECT') return;
    setRejectModalOpen(false);
    setLocalError(null);
  };

  const handleConfirmReject = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setLocalError('Please enter a short rejection reason.');
      return;
    }
    setLocalError(null);
    try {
      await onReject(tx.id, trimmed);
      setRejectModalOpen(false);
      setReason('');
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Could not reject request.'
      );
    }
  };

  return (
    <>
      <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceLg}>
        <View style={styles.submitterRow}>
          <View style={styles.submitterLeft}>
            <Text
              numberOfLines={1}
              style={[Typography.titleSmall, { fontWeight: '700' }]}
            >
              {authorName}
            </Text>
            <StatusPillBadge text={authorRole} containerColor={Colors.softSand} />
          </View>
          <Text style={[Typography.titleLarge, { fontWeight: '800' }]}>
            {formatRupees(tx.amount)}
          </Text>
        </View>

        <View style={styles.badgesRow}>
          <TransactionBadges tx={tx} rawLabels />
        </View>

        <View style={styles.noteBlock}>
          <Text style={Typography.bodyLarge}>{tx.note}</Text>
          <Text style={Typography.labelSmall}>
            {formatTimestamp(tx.created_at)}
          </Text>
        </View>

        {!!tx.receipt_url && (
          <View style={styles.receiptRow}>
            <ViewReceiptPill receiptUrl={tx.receipt_url} />
          </View>
        )}

        <View style={styles.actionRow}>
          <EditorialPillButton
            text={busyAction === 'APPROVE' ? 'Approving...' : 'Approve'}
            onPress={() => {
              if (!isBusy) void onApprove(tx.id);
            }}
            variant="POSITIVE_OLIVE"
            leadingIcon="checkmark"
            loading={busyAction === 'APPROVE'}
            compact
            enabled={!isBusy}
            style={{ flex: 1 }}
          />
          <EditorialPillButton
            text={busyAction === 'REJECT' ? 'Rejecting...' : 'Reject'}
            onPress={openRejectModal}
            variant="REJECT_RUST"
            leadingIcon="close"
            loading={busyAction === 'REJECT'}
            compact
            enabled={!isBusy}
            style={{ flex: 1 }}
          />
        </View>
      </PaperCard>

      <ReasonInputModal
        visible={rejectModalOpen}
        title="Reject Request"
        subtitle={`${authorName} · ${formatRupees(tx.amount)} — ${tx.note}`}
        label="Rejection Reason"
        placeholder="e.g. Missing receipt or wrong payment source"
        confirmText={busyAction === 'REJECT' ? 'Rejecting...' : 'Confirm Reject'}
        busy={busyAction === 'REJECT'}
        value={reason}
        error={localError}
        onChangeText={(txt) => {
          setReason(txt);
          if (localError) setLocalError(null);
        }}
        onClose={closeRejectModal}
        onConfirm={() => void handleConfirmReject()}
      />
    </>
  );
}

/**
 * Member reviewing an Admin's 24h REVIEW_WINDOW or FROZEN transaction.
 */
export function AdminReviewWindowCard({
  tx,
  busyAction,
  onApprove,
  onFreeze,
}: {
  tx: TransactionWithAuthor;
  busyAction: 'APPROVE' | 'FREEZE' | null;
  onApprove: (txId: string) => Promise<void>;
  onFreeze?: (txId: string, reason: string) => Promise<void>;
}) {
  const [freezeModalOpen, setFreezeModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isBusy = busyAction !== null;
  const isFrozen = tx.status === 'FROZEN';
  const authorName =
    tx.author?.full_name?.trim() || tx.author?.email || 'Admin';

  const openFreezeModal = () => {
    setLocalError(null);
    setReason('');
    setFreezeModalOpen(true);
  };

  const closeFreezeModal = () => {
    if (busyAction === 'FREEZE') return;
    setFreezeModalOpen(false);
    setLocalError(null);
  };

  const handleConfirmFreeze = async () => {
    if (!onFreeze) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setLocalError('Please enter a short reason to freeze this entry.');
      return;
    }
    setLocalError(null);
    try {
      await onFreeze(tx.id, trimmed);
      setFreezeModalOpen(false);
      setReason('');
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Could not freeze transaction.'
      );
    }
  };

  return (
    <>
      <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceLg}>
        <View style={styles.submitterRow}>
          <View style={styles.submitterLeft}>
            <Text
              numberOfLines={1}
              style={[Typography.titleSmall, { fontWeight: '700' }]}
            >
              {authorName}
            </Text>
            <StatusPillBadge
              text="ADMIN"
              containerColor={Colors.terracottaSoft}
            />
          </View>
          <Text style={[Typography.titleLarge, { fontWeight: '800' }]}>
            {formatRupees(tx.amount)}
          </Text>
        </View>

        <View style={styles.badgesRowSplit}>
          <TransactionBadges tx={tx} rawLabels />
          <StatusPillBadge
            text={
              isFrozen
                ? 'Frozen'
                : formatRemainingReviewTime(tx.auto_approve_at)
            }
            containerColor={isFrozen ? Colors.rustSoft : Colors.oliveSoft}
            contentColor={isFrozen ? Colors.rustAccent : Colors.deepEspresso}
          />
        </View>

        <View style={styles.noteBlock}>
          <Text style={Typography.bodyLarge}>{tx.note}</Text>
          <Text style={Typography.labelSmall}>
            {formatTimestamp(tx.created_at)}
          </Text>
        </View>

        {isFrozen && !!tx.freeze_reason && (
          <View style={styles.rejectionBox}>
            <Text
              style={[
                Typography.labelSmall,
                { fontWeight: '700', color: Colors.rustAccent },
              ]}
            >
              Freeze Reason
            </Text>
            <Text style={[Typography.bodySmall, { color: Colors.deepEspresso }]}>
              {tx.freeze_reason}
            </Text>
          </View>
        )}

        {!!tx.receipt_url && (
          <View style={styles.receiptRow}>
            <ViewReceiptPill receiptUrl={tx.receipt_url} />
          </View>
        )}

        <View style={styles.actionRow}>
          <EditorialPillButton
            text={
              busyAction === 'APPROVE'
                ? 'Approving...'
                : isFrozen
                ? 'Approve'
                : 'Approve Now'
            }
            onPress={() => {
              if (!isBusy) void onApprove(tx.id);
            }}
            variant="POSITIVE_OLIVE"
            leadingIcon="checkmark"
            loading={busyAction === 'APPROVE'}
            compact
            enabled={!isBusy}
            style={{ flex: 1 }}
          />
          {!isFrozen && onFreeze && (
            <EditorialPillButton
              text={busyAction === 'FREEZE' ? 'Freezing...' : 'Freeze'}
              onPress={openFreezeModal}
              variant="REJECT_RUST"
              leadingIcon="pause-circle-outline"
              loading={busyAction === 'FREEZE'}
              compact
              enabled={!isBusy}
              style={{ flex: 1 }}
            />
          )}
        </View>
      </PaperCard>

      <ReasonInputModal
        visible={freezeModalOpen}
        title="Freeze Admin Entry"
        subtitle={`${authorName} · ${formatRupees(tx.amount)} — ${tx.note}`}
        label="Freeze Reason"
        placeholder="e.g. Need receipt photo or unclear split"
        confirmText={busyAction === 'FREEZE' ? 'Freezing...' : 'Confirm Freeze'}
        busy={busyAction === 'FREEZE'}
        value={reason}
        error={localError}
        onChangeText={(txt) => {
          setReason(txt);
          if (localError) setLocalError(null);
        }}
        onClose={closeFreezeModal}
        onConfirm={() => void handleConfirmFreeze()}
      />
    </>
  );
}

export function JoinRequestCard({
  member,
  busyAction,
  onAccept,
  onReject,
}: {
  member: CommunityMemberWithProfile;
  busyAction: 'ACCEPT' | 'REJECT' | null;
  onAccept: (membershipId: string) => Promise<void>;
  onReject: (membershipId: string) => Promise<void>;
}) {
  const isBusy = busyAction !== null;
  const displayName =
    member.profile?.full_name?.trim() || member.profile?.email || 'New User';

  return (
    <PaperCard containerColor={Colors.lightPeachCream} padding={Tokens.spaceMd}>
      <View style={styles.submitterRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[Typography.titleSmall, { fontWeight: '700' }]}>
            {displayName}
          </Text>
          {!!member.profile?.email && (
            <Text style={Typography.bodySmall}>{member.profile.email}</Text>
          )}
        </View>
        <StatusPillBadge
          text="Join Request"
          containerColor={Colors.terracottaSoft}
        />
      </View>

      <View style={styles.actionRow}>
        <EditorialPillButton
          text={busyAction === 'ACCEPT' ? 'Accepting...' : 'Accept'}
          onPress={() => {
            if (!isBusy) void onAccept(member.id);
          }}
          variant="POSITIVE_OLIVE"
          leadingIcon="checkmark"
          loading={busyAction === 'ACCEPT'}
          compact
          enabled={!isBusy}
          style={{ flex: 1 }}
        />
        <EditorialPillButton
          text={busyAction === 'REJECT' ? 'Rejecting...' : 'Reject'}
          onPress={() => {
            if (!isBusy) void onReject(member.id);
          }}
          variant="REJECT_RUST"
          leadingIcon="close"
          loading={busyAction === 'REJECT'}
          compact
          enabled={!isBusy}
          style={{ flex: 1 }}
        />
      </View>
    </PaperCard>
  );
}

function ReasonInputModal({
  visible,
  title,
  subtitle,
  label,
  placeholder,
  confirmText,
  busy,
  value,
  error,
  onChangeText,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  subtitle: string;
  label: string;
  placeholder: string;
  confirmText: string;
  busy: boolean;
  value: string;
  error: string | null;
  onChangeText: (txt: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={Typography.titleMedium}>{title}</Text>
            <Pressable
              onPress={onClose}
              disabled={busy}
              style={styles.modalCloseBtn}
              accessibilityLabel={`Close ${title}`}
            >
              <Ionicons name="close" size={18} color={Colors.deepEspresso} />
            </Pressable>
          </View>

          <Text style={Typography.bodySmall}>{subtitle}</Text>

          <EditorialTextField
            value={value}
            onChangeText={(txt) => onChangeText(txt.replace(/[\r\n]+/g, ' '))}
            label={label}
            placeholder={placeholder}
            editable={!busy}
            maxLength={160}
            returnKeyType="done"
            onSubmitEditing={onConfirm}
          />

          {error && (
            <Text
              style={[
                Typography.bodySmall,
                { color: Colors.rustAccent, fontWeight: '600' },
              ]}
            >
              {error}
            </Text>
          )}

          <View style={styles.modalActions}>
            <EditorialPillButton
              text="Cancel"
              onPress={onClose}
              variant="SECONDARY_CREAM"
              compact
              enabled={!busy}
              style={{ flex: 1 }}
            />
            <EditorialPillButton
              text={confirmText}
              onPress={onConfirm}
              variant="PRIMARY_TERRACOTTA"
              compact
              loading={busy}
              enabled={!busy}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ContriDueNotificationCard({
  cycleLabel,
  due,
  onPayContri,
  onDismiss,
}: {
  cycleLabel: string;
  due: MemberCycleDueRow;
  onPayContri: (amount: number) => void;
  onDismiss: (dueId: string) => Promise<void>;
}) {
  const [dismissing, setDismissing] = useState(false);

  return (
    <PaperCard containerColor={Colors.oliveSoft} padding={Tokens.spaceMd}>
      <View style={styles.dueHeaderRow}>
        <View style={styles.dueTitleWrap}>
          <Ionicons
            name="notifications-outline"
            size={18}
            color={Colors.deepEspresso}
          />
          <Text style={[Typography.titleSmall, { fontWeight: '800', flex: 1 }]}>
            {cycleLabel} Contri Due: {formatRupees(due.due_amount)}
          </Text>
        </View>
        <Pressable
          onPress={async () => {
            if (dismissing) return;
            setDismissing(true);
            try {
              await onDismiss(due.id);
            } finally {
              setDismissing(false);
            }
          }}
          disabled={dismissing}
          accessibilityLabel="Dismiss contri notification"
          style={styles.dueDismissBtn}
        >
          <Ionicons name="close" size={14} color={Colors.deepEspresso} />
        </Pressable>
      </View>

      <Text
        numberOfLines={1}
        style={[
          Typography.bodySmall,
          { color: Colors.deepEspresso, marginTop: 4 },
        ]}
      >
        {formatRupees(due.base_contri)} base −{' '}
        {formatRupees(due.previous_own_spent)} last month&apos;s own-money
      </Text>

      <View style={{ marginTop: 10 }}>
        <EditorialPillButton
          text="Pay / Add Contri"
          onPress={() => onPayContri(due.due_amount)}
          variant="PRIMARY_TERRACOTTA"
          leadingIcon="wallet-outline"
          compact
        />
      </View>
    </PaperCard>
  );
}

export function DashboardHeader({
  title,
  subtitle,
  roleLabel,
  badgeColor,
  rightSlot,
  loading,
}: {
  title: string;
  subtitle?: string;
  roleLabel: string;
  badgeColor: string;
  rightSlot?: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={Typography.headlineSmall}>
          {title}
        </Text>
        {!!subtitle && (
          <Text numberOfLines={1} style={Typography.bodySmall}>
            {subtitle}
          </Text>
        )}
      </View>
      <View style={styles.headerRight}>
        {loading && (
          <ActivityIndicator size="small" color={Colors.warmTerracotta} />
        )}
        {rightSlot}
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
  submitterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  submitterLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgesRow: {
    marginTop: 8,
  },
  badgesRowSplit: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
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
  noteBlock: {
    marginTop: 10,
    gap: 3,
  },
  cardFooterRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.rustSoft,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cancelMiniText: {
    ...Typography.labelSmall,
    fontWeight: '700',
    color: Colors.rustAccent,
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
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dueTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dueDismissBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: 1,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
