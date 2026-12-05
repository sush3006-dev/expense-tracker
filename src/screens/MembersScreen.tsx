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
import * as Clipboard from 'expo-clipboard';
import {
  EditorialPillButton,
  MemberAvatarCircle,
  PaperCard,
  StatusPillBadge,
} from '../components/FlatPoolComponents';
import { MonthSelectorPill } from '../components/MonthSelectorPill';
import {
  canRolloverToCurrentMonth,
  getCurrentCalendarMonthLabel,
  getNextRolloverOpenDateLabel,
} from '../lib/community';
import { Colors, Tokens, Typography } from '../theme/theme';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  TransactionWithAuthor,
  UserRole,
} from '../types/database';
import {
  computeMemberBalances,
  MemberBalanceSummary,
} from '../utils/finance';
import { formatRupees, toInitials } from '../utils/format';

const ROLE_BADGE_BG: Record<UserRole, string> = {
  ADMIN: Colors.terracottaSoft,
  MEMBER: Colors.softSand,
};

interface MembersScreenProps {
  role: UserRole;
  inviteCode: string;
  members: CommunityMemberWithProfile[];
  transactions: TransactionWithAuthor[];
  cycles: BillingCycleRow[];
  selectedCycle: BillingCycleRow | null;
  isArchivedCycle: boolean;
  currentUserId: string;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSelectCycle: (cycleId: string) => void;
  onOpenRollover: () => void;
  onSelectMember: (userId: string) => void;
}

export function MembersScreen({
  role,
  inviteCode,
  members,
  transactions,
  cycles,
  selectedCycle,
  isArchivedCycle,
  currentUserId,
  loading,
  error,
  onRefresh,
  onSelectCycle,
  onOpenRollover,
  onSelectMember,
}: MembersScreenProps) {
  const [copied, setCopied] = useState(false);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'ACTIVE'),
    [members]
  );

  const memberBalances = useMemo(
    () => computeMemberBalances(transactions, activeMembers),
    [transactions, activeMembers]
  );

  const activeCycle = useMemo(
    () => cycles.find((c) => c.status === 'ACTIVE') ?? selectedCycle,
    [cycles, selectedCycle]
  );
  const canRollover = canRolloverToCurrentMonth(activeCycle);
  const currentCalendarLabel = getCurrentCalendarMonthLabel();
  const nextRolloverOpenLabel = getNextRolloverOpenDateLabel(activeCycle);

  const handleCopyInviteCode = async () => {
    await Clipboard.setStringAsync(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
        <View style={styles.headerRow}>
          <Text style={Typography.headlineSmall}>
            Members ({activeMembers.length})
          </Text>
          <View style={styles.headerRight}>
            {isArchivedCycle && (
              <StatusPillBadge
                text="Archived (Read-Only)"
                containerColor={Colors.softSand}
              />
            )}
            <MonthSelectorPill
              cycles={cycles}
              selectedCycle={selectedCycle}
              onSelectCycle={onSelectCycle}
            />
          </View>
        </View>

        {role === 'ADMIN' && !!inviteCode && (
          <PaperCard containerColor={Colors.softSand} padding={Tokens.spaceMd}>
            <View style={styles.inviteRow}>
              <View style={{ gap: 2 }}>
                <Text style={Typography.labelSmall}>Invite Code</Text>
                <Text style={styles.inviteCodeText}>{inviteCode}</Text>
              </View>
              <Pressable
                onPress={() => void handleCopyInviteCode()}
                style={({ pressed }) => [
                  styles.copyPill,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons
                  name={copied ? 'checkmark' : 'copy-outline'}
                  size={15}
                  color={Colors.deepEspresso}
                />
                <Text style={styles.copyText}>
                  {copied ? 'Copied' : 'Copy Code'}
                </Text>
              </Pressable>
            </View>
          </PaperCard>
        )}

        {role === 'ADMIN' && !isArchivedCycle && (
          <View style={{ gap: 6 }}>
            <EditorialPillButton
              text={
                canRollover
                  ? `Start ${currentCalendarLabel}`
                  : 'Start New Month'
              }
              onPress={onOpenRollover}
              variant="PRIMARY_TERRACOTTA"
              leadingIcon="calendar-outline"
              enabled={canRollover}
            />
            {!canRollover && (
              <Text style={styles.rolloverLockHint}>
                Next rollover opens on {nextRolloverOpenLabel}
              </Text>
            )}
          </View>
        )}

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        {memberBalances.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              No active flatmates found yet.
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {memberBalances.map((item, idx) => (
              <MemberBalanceCard
                key={item.member.id}
                item={item}
                colorIndex={idx}
                isCurrentUser={item.member.user_id === currentUserId}
                onPress={() => onSelectMember(item.member.user_id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MemberBalanceCard({
  item,
  colorIndex,
  isCurrentUser,
  onPress,
}: {
  item: MemberBalanceSummary;
  colorIndex: number;
  isCurrentUser: boolean;
  onPress: () => void;
}) {
  const displayName =
    item.member.profile?.full_name?.trim() ||
    item.member.profile?.email ||
    'Flatmate';

  return (
    <PaperCard containerColor={Colors.lightPeachCream} onPress={onPress}>
      <View style={styles.cardTopRow}>
        <MemberAvatarCircle
          initials={toInitials(displayName)}
          colorIndex={colorIndex}
        />

        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={Typography.titleMedium}>
              {displayName}
              {isCurrentUser ? ' (You)' : ''}
            </Text>
            <StatusPillBadge
              text={item.member.role}
              containerColor={ROLE_BADGE_BG[item.member.role]}
            />
          </View>
        </View>
      </View>

      <View style={styles.metricsBox}>
        <View style={styles.metricCol}>
          <Text style={Typography.labelSmall}>Contri Paid</Text>
          <Text style={[Typography.titleSmall, { fontWeight: '700' }]}>
            {formatRupees(item.contriPaid)}
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View style={styles.metricCol}>
          <Text style={Typography.labelSmall}>Own Spent</Text>
          <Text style={[Typography.titleSmall, { fontWeight: '700' }]}>
            {formatRupees(item.ownSpent)}
          </Text>
        </View>
      </View>

      <View style={styles.cardHintRow}>
        <Text style={styles.cardHintText}>View own-money expenses</Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={Colors.espressoMuted}
        />
      </View>
    </PaperCard>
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
    gap: Tokens.spaceMd,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  inviteCodeText: {
    fontFamily: 'Nunito',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 3.5,
    color: Colors.deepEspresso,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.lightPeachCream,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  copyText: {
    ...Typography.labelMedium,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  listGap: {
    gap: Tokens.spaceMd,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricsBox: {
    marginTop: Tokens.spaceMd,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.softSand,
    borderRadius: 12,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  metricCol: {
    flex: 1,
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(74, 53, 37, 0.25)',
    marginHorizontal: 12,
  },
  cardHintRow: {
    marginTop: Tokens.spaceSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  cardHintText: {
    ...Typography.labelSmall,
    color: Colors.espressoMuted,
    fontWeight: '600',
  },
  rolloverLockHint: {
    ...Typography.labelSmall,
    color: Colors.espressoMuted,
    textAlign: 'center',
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});
