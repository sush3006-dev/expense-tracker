import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusPillBadge } from './FlatPoolComponents';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { BillingCycleRow } from '../types/database';

interface MonthSelectorPillProps {
  cycles: BillingCycleRow[];
  selectedCycle: BillingCycleRow | null;
  onSelectCycle: (cycleId: string) => void;
}

export function MonthSelectorPill({
  cycles,
  selectedCycle,
  onSelectCycle,
}: MonthSelectorPillProps) {
  const [open, setOpen] = useState(false);

  if (!selectedCycle && cycles.length === 0) {
    return null;
  }

  const label = selectedCycle?.label ?? 'Current';
  const isClosed = selectedCycle?.status === 'CLOSED';

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.pill,
          {
            backgroundColor: isClosed ? Colors.softSand : Colors.lightPeachCream,
          },
          pressed && { opacity: 0.85 },
        ]}
      >
        <Ionicons
          name="calendar-outline"
          size={13}
          color={Colors.deepEspresso}
        />
        <Text numberOfLines={1} style={styles.pillText}>
          {label}
        </Text>
        <Ionicons
          name="chevron-down"
          size={13}
          color={Colors.deepEspresso}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={Typography.titleMedium}>Select Billing Month</Text>
              <Pressable
                onPress={() => setOpen(false)}
                style={styles.closeBtn}
                accessibilityLabel="Close month selector"
              >
                <Ionicons name="close" size={18} color={Colors.deepEspresso} />
              </Pressable>
            </View>

            <ScrollView
              style={{ maxHeight: 320 }}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
            >
              {cycles.map((cycle) => {
                const isSelected = cycle.id === selectedCycle?.id;
                const isActive = cycle.status === 'ACTIVE';

                return (
                  <Pressable
                    key={cycle.id}
                    onPress={() => {
                      onSelectCycle(cycle.id);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.cycleRow,
                      isSelected && styles.cycleRowSelected,
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <View style={styles.cycleLeft}>
                      <Text style={Typography.titleSmall}>{cycle.label}</Text>
                      <StatusPillBadge
                        text={isActive ? 'Active' : 'Closed'}
                        containerColor={
                          isActive ? Colors.oliveSoft : Colors.softSand
                        }
                      />
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={Colors.warmTerracotta}
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: {
    ...Typography.labelSmall,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 53, 37, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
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
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.softSand,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: Tokens.spaceSm,
  },
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.lightPeachCream,
    borderRadius: 14,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  cycleRowSelected: {
    backgroundColor: Colors.terracottaSoft,
    borderWidth: Tokens.borderWidth,
  },
  cycleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
