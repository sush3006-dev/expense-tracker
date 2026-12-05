import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EditorialPillButton,
  MinimalFlatLineArt,
  PaperCard,
  StatusPillBadge,
} from '../components/FlatPoolComponents';
import { useAuth } from '../context/AuthContext';
import { cancelMembershipRequest } from '../lib/community';
import { Colors, Tokens, Typography } from '../theme/theme';

export function WaitingApprovalScreen() {
  const {
    membership,
    community,
    profile,
    session,
    isRefreshingMembership,
    refreshMembership,
    setMembershipState,
    signOut,
  } = useAuth();
  const [canceling, setCanceling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const userId = profile?.id ?? session?.user.id ?? '';

  const handleCancel = async () => {
    if (!membership || !userId) return;
    setErrorMsg(null);
    setCanceling(true);
    try {
      await cancelMembershipRequest({
        membershipId: membership.id,
        userId,
      });
      setMembershipState(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not cancel join request.'
      );
    } finally {
      setCanceling(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.centerColumn}>
        <View style={styles.heroBlock}>
          <MinimalFlatLineArt width={150} height={130} showClockBadge />
          <StatusPillBadge
            text="Pending Approval"
            containerColor={Colors.terracottaSoft}
          />
          <Text style={[Typography.headlineSmall, { textAlign: 'center' }]}>
            Waiting for Admin Approval
          </Text>
        </View>

        <PaperCard containerColor={Colors.lightPeachCream}>
          <View style={styles.cardContent}>
            <Text style={[Typography.titleMedium, { textAlign: 'center' }]}>
              {community?.name || 'Flat Community'}
            </Text>
            {!!community?.invite_code && (
              <StatusPillBadge
                text={`Invite Code: ${community.invite_code}`}
                containerColor={Colors.softSand}
              />
            )}
            <Text
              style={[
                Typography.bodyMedium,
                { color: Colors.espressoMuted, textAlign: 'center' },
              ]}
            >
              Your flat Admin needs to accept your join request before you can
              view the ledger.
            </Text>
          </View>
        </PaperCard>

        {errorMsg && (
          <Text
            style={[
              Typography.bodySmall,
              { color: Colors.rustAccent, textAlign: 'center', fontWeight: '600' },
            ]}
          >
            {errorMsg}
          </Text>
        )}

        <View style={styles.actions}>
          <EditorialPillButton
            text={isRefreshingMembership ? 'Checking...' : 'Refresh Status'}
            onPress={() => void refreshMembership()}
            variant="PRIMARY_TERRACOTTA"
            leadingIcon={isRefreshingMembership ? undefined : 'refresh'}
            enabled={!isRefreshingMembership && !canceling}
          />
          <EditorialPillButton
            text={canceling ? 'Canceling...' : 'Cancel Request'}
            onPress={() => void handleCancel()}
            variant="SECONDARY_CREAM"
            enabled={!canceling && !isRefreshingMembership}
          />
        </View>

        <Pressable
          onPress={() => void signOut()}
          disabled={canceling || isRefreshingMembership}
          style={styles.signOutLink}
        >
          <Text
            style={[
              Typography.labelMedium,
              { color: Colors.espressoMuted, textDecorationLine: 'underline' },
            ]}
          >
            Sign out
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXl,
  },
  centerColumn: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: Tokens.spaceLg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: 10,
  },
  cardContent: {
    alignItems: 'center',
    gap: 10,
  },
  actions: {
    gap: 10,
  },
  signOutLink: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
});
