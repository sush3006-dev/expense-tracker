import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ApprovedHistoryRow } from '../components/FlatOverviewSection';
import { PaperCard, StatusPillBadge } from '../components/FlatPoolComponents';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { TransactionWithAuthor } from '../types/database';
import { isEffectivelyApproved } from '../utils/finance';

interface ApprovedHistoryScreenProps {
  communityName: string;
  cycleLabel?: string;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  onRefresh: () => void;
  onBack: () => void;
}

export function ApprovedHistoryScreen({
  communityName,
  cycleLabel,
  transactions,
  loading,
  onRefresh,
  onBack,
}: ApprovedHistoryScreenProps) {
  const approvedHistory = useMemo(() => {
    const nowMs = Date.now();
    return transactions.filter((tx) => isEffectivelyApproved(tx, nowMs));
  }, [transactions]);

  const renderItem = useCallback(
    ({ item }: { item: TransactionWithAuthor }) => (
      <ApprovedHistoryRow tx={item} />
    ),
    []
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.headerBlock}>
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

          <StatusPillBadge
            text={`${approvedHistory.length} entries`}
            containerColor={Colors.softSand}
          />
        </View>

        <View style={styles.titleRow}>
          <Text style={Typography.headlineSmall}>Approved History</Text>
          <Text numberOfLines={1} style={Typography.bodySmall}>
            {communityName}
            {cycleLabel ? ` · ${cycleLabel}` : ''} · Approved &amp; 24h
            auto-approved entries
          </Text>
        </View>
      </View>

      <FlatList
        data={approvedHistory}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: Tokens.spaceSm }} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            tintColor={Colors.warmTerracotta}
          />
        }
        ListEmptyComponent={
          <PaperCard
            containerColor={Colors.lightPeachCream}
            padding={Tokens.spaceXl}
          >
            <View style={styles.emptyBox}>
              <Ionicons
                name="receipt-outline"
                size={24}
                color={Colors.espressoMuted}
              />
              <Text style={Typography.titleSmall}>No approved entries yet.</Text>
            </View>
          </PaperCard>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  headerBlock: {
    paddingHorizontal: Tokens.spaceXl,
    paddingTop: Tokens.spaceLg,
    paddingBottom: Tokens.spaceMd,
    gap: Tokens.spaceMd,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
  titleRow: {
    gap: 2,
  },
  listContent: {
    paddingHorizontal: Tokens.spaceXl,
    paddingBottom: Tokens.spaceXl,
  },
  emptyBox: {
    alignItems: 'center',
    gap: 8,
  },
});
