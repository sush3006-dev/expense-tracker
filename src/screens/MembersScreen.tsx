import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  MemberAvatarCircle,
  PaperCard,
  StatusPillBadge,
} from '../components/FlatPoolComponents';
import { Colors, Tokens, Typography } from '../theme/theme';
import {
  ProfileRow,
  TransactionWithAuthor,
  UserRole,
  UserRoleLabel,
} from '../types/database';
import {
  computeFlatFinancialSummary,
  computeMemberBalances,
  MemberBalanceSummary,
} from '../utils/finance';
import { formatRupees, toInitials } from '../utils/format';

const ROLE_BADGE_BG: Record<UserRole, string> = {
  ADMIN: Colors.terracottaSoft,
  SUPER_ADMIN: Colors.oliveSoft,
  MEMBER: Colors.softSand,
};

interface MembersScreenProps {
  profiles: ProfileRow[];
  transactions: TransactionWithAuthor[];
  currentUserId: string;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function MembersScreen({
  profiles,
  transactions,
  currentUserId,
  loading,
  error,
  onRefresh,
}: MembersScreenProps) {
  const summary = useMemo(
    () => computeFlatFinancialSummary(transactions, profiles.length),
    [transactions, profiles.length]
  );

  const memberBalances = useMemo(
    () => computeMemberBalances(transactions, profiles),
    [transactions, profiles]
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
        <View style={styles.headerBlock}>
          <View style={styles.headerRow}>
            <Text style={Typography.headlineSmall}>
              Members ({profiles.length})
            </Text>
            <StatusPillBadge
              text={`Per Head: ${formatRupees(summary.perPersonShare)}`}
              containerColor={Colors.softSand}
            />
          </View>
          <Text style={Typography.bodySmall}>
            Live balances calculated from approved contributions &amp; expenses
          </Text>
        </View>

        {error && (
          <Text style={[Typography.bodySmall, styles.errorText]}>{error}</Text>
        )}

        {memberBalances.length === 0 ? (
          <PaperCard containerColor={Colors.lightPeachCream}>
            <Text style={[Typography.bodyMedium, { color: Colors.espressoMuted }]}>
              No flatmates found yet.
            </Text>
          </PaperCard>
        ) : (
          <View style={styles.listGap}>
            {memberBalances.map((item, idx) => (
              <MemberBalanceCard
                key={item.profile.id}
                item={item}
                colorIndex={idx}
                isCurrentUser={item.profile.id === currentUserId}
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
}: {
  item: MemberBalanceSummary;
  colorIndex: number;
  isCurrentUser: boolean;
}) {
  const displayName =
    item.profile.full_name?.trim() || item.profile.email || 'Flatmate';

  const netBadge =
    item.statusKind === 'GETS_BACK'
      ? {
          text: `Gets back ${formatRupees(item.roundedAbsNet)}`,
          bg: Colors.oliveSoft,
          fg: '#4B5B2A',
        }
      : item.statusKind === 'OWES'
      ? {
          text: `Owes ${formatRupees(item.roundedAbsNet)}`,
          bg: Colors.terracottaSoft,
          fg: Colors.rustAccent,
        }
      : {
          text: 'Settled',
          bg: Colors.softSand,
          fg: Colors.deepEspresso,
        };

  return (
    <PaperCard containerColor={Colors.lightPeachCream}>
      <View style={styles.cardTopRow}>
        <MemberAvatarCircle
          initials={toInitials(displayName)}
          colorIndex={colorIndex}
        />

        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={Typography.titleMedium}>
              {displayName}
              {isCurrentUser ? ' (You)' : ''}
            </Text>
            <StatusPillBadge
              text={UserRoleLabel[item.profile.role]}
              containerColor={ROLE_BADGE_BG[item.profile.role]}
            />
          </View>

          <View style={styles.netRow}>
            <StatusPillBadge
              text={netBadge.text}
              containerColor={netBadge.bg}
              contentColor={netBadge.fg}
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
  headerBlock: {
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  netRow: {
    flexDirection: 'row',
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
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
});

