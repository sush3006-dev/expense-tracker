import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
} from '../components/FlatPoolComponents';
import {
  canRolloverToCurrentMonth,
  getCurrentCalendarMonthLabel,
  type RolloverMemberDueInput,
} from '../lib/community';
import { Colors, Tokens, Typography } from '../theme/theme';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  TransactionWithAuthor,
} from '../types/database';
import { isEffectivelyApproved } from '../utils/finance';
import {
  formatRupees,
  getErrorMessage,
  validatePositiveAmount,
} from '../utils/format';

interface RolloverModalProps {
  visible: boolean;
  activeCycle: BillingCycleRow | null;
  defaultBaseContri: number;
  members: CommunityMemberWithProfile[];
  cycleTransactions: TransactionWithAuthor[];
  onDismiss: () => void;
  onConfirm: (params: {
    baseContri: number;
    memberDues: RolloverMemberDueInput[];
  }) => Promise<void>;
}

export function RolloverModal({
  visible,
  activeCycle,
  defaultBaseContri,
  members,
  cycleTransactions,
  onDismiss,
  onConfirm,
}: RolloverModalProps) {
  const insets = useSafeAreaInsets();
  const [baseContriText, setBaseContriText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const targetMonthLabel = getCurrentCalendarMonthLabel();
  const canRollover = canRolloverToCurrentMonth(activeCycle);

  useEffect(() => {
    if (visible) {
      const initialBase =
        activeCycle && activeCycle.base_contri_amount > 0
          ? activeCycle.base_contri_amount
          : defaultBaseContri;
      setBaseContriText(
        initialBase > 0 ? String(Math.round(initialBase)) : '0'
      );
      setErrorMsg(null);
      setSubmitting(false);
    }
  }, [visible, activeCycle, defaultBaseContri]);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'ACTIVE'),
    [members]
  );

  const ownSpentByUser = useMemo(() => {
    const nowMs = Date.now();
    const map = new Map<string, number>();
    for (const tx of cycleTransactions) {
      if (
        tx.type === 'EXPENSE' &&
        tx.payment_source === 'OWN_MONEY' &&
        isEffectivelyApproved(tx, nowMs)
      ) {
        map.set(tx.user_id, (map.get(tx.user_id) ?? 0) + tx.amount);
      }
    }
    return map;
  }, [cycleTransactions]);

  const parsedBase = useMemo(() => {
    const num = Number(baseContriText.trim());
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }, [baseContriText]);

  const memberPreviewList = useMemo(
    () =>
      activeMembers.map((member) => {
        const name =
          member.profile?.full_name?.trim() ||
          member.profile?.email ||
          'Flatmate';
        const ownSpent = ownSpentByUser.get(member.user_id) ?? 0;
        const nextDue = Math.max(0, parsedBase - ownSpent);
        return {
          member,
          name,
          ownSpent,
          nextDue,
        };
      }),
    [activeMembers, ownSpentByUser, parsedBase]
  );

  const handleConfirm = async () => {
    if (submitting) return;
    setErrorMsg(null);
    if (!canRollover) {
      setErrorMsg('Cannot start a future billing month before it begins.');
      return;
    }

    const check = validatePositiveAmount(baseContriText);
    if (check.error || check.value === null) {
      setErrorMsg(
        check.error ?? 'Base monthly contri must be greater than ₹0.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const memberDues: RolloverMemberDueInput[] = memberPreviewList.map(
        (item) => ({
          userId: item.member.user_id,
          previousOwnSpent: item.ownSpent,
        })
      );
      await onConfirm({
        baseContri: check.value,
        memberDues,
      });
      onDismiss();
    } catch (err) {
      console.error('[RolloverModal] Rollover failed:', err);
      setErrorMsg(getErrorMessage(err, 'Could not roll over month.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={submitting ? undefined : onDismiss}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, Tokens.spaceXl) },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={Typography.titleLarge}>
                Start {targetMonthLabel}
              </Text>
              <Text style={Typography.bodySmall}>
                Closes {activeCycle?.label ?? 'current cycle'} &amp; notifies
                members
              </Text>
            </View>
            <Pressable
              onPress={onDismiss}
              disabled={submitting}
              style={styles.closeBtn}
              accessibilityLabel="Close rollover modal"
            >
              <Ionicons name="close" size={18} color={Colors.deepEspresso} />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 460 }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Auto-locked real-world month indicator */}
            <PaperCard
              containerColor={Colors.softSand}
              cornerRadius={14}
              paddingHorizontal={14}
              paddingVertical={10}
            >
              <View style={styles.lockedMonthRow}>
                <View style={{ gap: 2 }}>
                  <Text style={Typography.labelSmall}>New Billing Month</Text>
                  <Text style={[Typography.titleSmall, { fontWeight: '800' }]}>
                    {targetMonthLabel}
                  </Text>
                </View>
                <StatusPillBadge
                  text="Current Month"
                  containerColor={Colors.oliveSoft}
                />
              </View>
            </PaperCard>

            <EditorialTextField
              value={baseContriText}
              onChangeText={(txt) => {
                setBaseContriText(txt.replace(/[^0-9.]/g, '').slice(0, 10));
                if (errorMsg) setErrorMsg(null);
              }}
              label="Base Monthly Contri (Per Person)"
              placeholder="0"
              leadingText="₹ "
              keyboardType="decimal-pad"
              editable={!submitting}
            />

            <View style={styles.breakdownHeader}>
              <Text style={Typography.titleSmall}>
                Member Contri Breakdown
              </Text>
              <StatusPillBadge
                text={`${memberPreviewList.length} active`}
                containerColor={Colors.softSand}
              />
            </View>

            <View style={styles.breakdownList}>
              {memberPreviewList.map(({ member, name, ownSpent, nextDue }) => (
                <PaperCard
                  key={member.id}
                  containerColor={Colors.lightPeachCream}
                  cornerRadius={14}
                  paddingHorizontal={12}
                  paddingVertical={10}
                >
                  <View style={styles.memberRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.nameBadgeRow}>
                        <Text numberOfLines={1} style={Typography.titleSmall}>
                          {name}
                        </Text>
                        <StatusPillBadge
                          text={member.role}
                          containerColor={
                            member.role === 'ADMIN'
                              ? Colors.terracottaSoft
                              : Colors.softSand
                          }
                        />
                      </View>
                      <Text style={Typography.bodySmall}>
                        Own-Money Spent: {formatRupees(ownSpent)}
                      </Text>
                    </View>

                    <View style={styles.dueCol}>
                      <Text style={Typography.labelSmall}>Next Due</Text>
                      <Text
                        style={[
                          Typography.titleMedium,
                          {
                            fontWeight: '800',
                            color:
                              nextDue > 0
                                ? Colors.warmTerracotta
                                : Colors.oliveSage,
                          },
                        ]}
                      >
                        {formatRupees(nextDue)}
                      </Text>
                    </View>
                  </View>
                </PaperCard>
              ))}
            </View>

            {errorMsg && (
              <Text style={[Typography.bodySmall, styles.errorText]}>
                {errorMsg}
              </Text>
            )}
          </ScrollView>

          <View style={styles.footerActions}>
            <EditorialPillButton
              text="Cancel"
              onPress={onDismiss}
              variant="SECONDARY_CREAM"
              compact
              enabled={!submitting}
              style={{ flex: 1 }}
            />
            <EditorialPillButton
              text={submitting ? 'Rolling over...' : 'Confirm & Notify Members'}
              onPress={() => void handleConfirm()}
              variant="PRIMARY_TERRACOTTA"
              compact
              loading={submitting}
              enabled={!submitting && canRollover}
              style={{ flex: 1.5 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(74, 53, 37, 0.45)',
  },
  sheet: {
    backgroundColor: Colors.paperCream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: Tokens.borderWidth,
    borderLeftWidth: Tokens.borderWidth,
    borderRightWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: Tokens.spaceXl,
    paddingTop: Tokens.spaceLg,
    paddingBottom: Tokens.spaceXl,
    gap: Tokens.spaceMd,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    gap: Tokens.spaceMd,
    paddingBottom: Tokens.spaceSm,
  },
  lockedMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  breakdownList: {
    gap: Tokens.spaceSm,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  dueCol: {
    alignItems: 'flex-end',
    gap: 1,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});
