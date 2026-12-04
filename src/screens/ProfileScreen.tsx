import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PaperCard, StatusPillBadge } from '../components/FlatPoolComponents';
import { useAuth } from '../context/AuthContext';
import { Colors, Tokens, Typography } from '../theme/theme';
import { UserRole, UserRoleLabel } from '../types/database';

const ROLE_BADGE_COLOR: Record<UserRole, string> = {
  MEMBER: Colors.softSand,
  ADMIN: Colors.terracottaSoft,
  SUPER_ADMIN: Colors.oliveSoft,
};

interface ProfileScreenProps {
  role: UserRole;
}

export function ProfileScreen({ role }: ProfileScreenProps) {
  const { profile, isRefreshingRole, profileError, refreshRole, signOut } =
    useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.content}>
        <PaperCard containerColor={Colors.lightPeachCream}>
          <View style={styles.identityBlock}>
            <View style={styles.nameRow}>
              <Text style={[Typography.titleLarge, { flex: 1 }]}>
                {profile?.full_name || 'Flatmate'}
              </Text>
              <StatusPillBadge
                text={UserRoleLabel[role]}
                containerColor={ROLE_BADGE_COLOR[role]}
              />
            </View>
            <Text style={Typography.bodyMedium}>
              {profile?.email || ''}
            </Text>
          </View>
        </PaperCard>

        {profileError && (
          <Text style={[Typography.bodySmall, styles.errorText]}>
            {profileError}
          </Text>
        )}

        <View style={styles.actions}>
          <Pressable
            onPress={refreshRole}
            disabled={isRefreshingRole || signingOut}
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && !isRefreshingRole && { opacity: 0.9 },
              (isRefreshingRole || signingOut) && { opacity: 0.7 },
            ]}
          >
            {isRefreshingRole ? (
              <ActivityIndicator size="small" color={Colors.creamWhite} />
            ) : (
              <Text style={styles.refreshButtonText}>Refresh Role</Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleSignOut}
            disabled={signingOut || isRefreshingRole}
            style={({ pressed }) => [
              styles.signOutButton,
              pressed && !signingOut && { opacity: 0.88 },
              (signingOut || isRefreshingRole) && { opacity: 0.7 },
            ]}
          >
            {signingOut ? (
              <ActivityIndicator size="small" color={Colors.deepEspresso} />
            ) : (
              <Text style={styles.signOutText}>Sign Out</Text>
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  content: {
    flex: 1,
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceLg,
    justifyContent: 'space-between',
  },
  identityBlock: {
    gap: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
    marginTop: 8,
  },
  actions: {
    gap: 12,
    paddingBottom: Tokens.spaceSm,
  },
  refreshButton: {
    height: 50,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
  signOutButton: {
    height: 50,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
});
