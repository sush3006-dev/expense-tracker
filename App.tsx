import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FlatPoolBottomBar } from './src/components/FlatPoolComponents';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { fetchFlatData, reviewTransaction } from './src/lib/transactions';
import { ApprovalsScreen } from './src/screens/ApprovalsScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MembersScreen } from './src/screens/MembersScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { QuickAddModal } from './src/screens/QuickAddModal';
import { Colors, Tokens, Typography } from './src/theme/theme';
import { AppTab } from './src/types/app';
import type {
  ProfileRow,
  TransactionWithAuthor,
  UserRole,
} from './src/types/database';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito: require('./assets/fonts/nunito.ttf'),
    DMSans: require('./assets/fonts/dm_sans.ttf'),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={[styles.root, styles.centered]}>
        <StatusBar style="dark" />
        <ActivityIndicator size="small" color={Colors.warmTerracotta} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootRouter() {
  const {
    session,
    profile,
    role,
    isLoading,
    isRefreshingRole,
    profileError,
    refreshRole,
    signOut,
  } = useAuth();

  if (isLoading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <StatusBar style="dark" />
        <ActivityIndicator size="small" color={Colors.warmTerracotta} />
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (profileError && !profile) {
    return (
      <View style={[styles.root, styles.errorContainer]}>
        <StatusBar style="dark" />
        <Text style={[Typography.titleMedium, { textAlign: 'center' }]}>
          Could not load your profile
        </Text>
        <Text
          style={[
            Typography.bodySmall,
            { textAlign: 'center', color: Colors.rustAccent },
          ]}
        >
          {profileError}
        </Text>
        <Pressable
          onPress={refreshRole}
          disabled={isRefreshingRole}
          style={styles.retryButton}
        >
          {isRefreshingRole ? (
            <ActivityIndicator size="small" color={Colors.creamWhite} />
          ) : (
            <Text style={styles.retryText}>Retry</Text>
          )}
        </Pressable>
        <Pressable onPress={signOut} style={styles.secondaryButton}>
          <Text style={styles.secondaryText}>Sign Out</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <NavigationShell
      role={role}
      currentUserId={profile?.id ?? session.user.id}
    />
  );
}

function NavigationShell({
  role,
  currentUserId,
}: {
  role: UserRole;
  currentUserId: string;
}) {
  const [activeTab, setActiveTab] = useState<AppTab>('HOME');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  const [transactions, setTransactions] = useState<TransactionWithAuthor[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (role === 'MEMBER' && activeTab === 'APPROVALS') {
      setActiveTab('HOME');
    }
  }, [role, activeTab]);

  const loadFlatData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const result = await fetchFlatData();
      setTransactions(result.transactions);
      setProfiles(result.profiles);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Failed to load flat data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadFlatData();
  }, [loadFlatData, role]);

  const handleApprove = useCallback(
    async (txId: string) => {
      setDataError(null);
      try {
        await reviewTransaction({ transactionId: txId, decision: 'APPROVED' });
        await loadFlatData();
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not approve transaction.'
        );
      }
    },
    [loadFlatData]
  );

  const handleReject = useCallback(
    async (txId: string, reason: string) => {
      setDataError(null);
      try {
        await reviewTransaction({
          transactionId: txId,
          decision: 'REJECTED',
          rejectionReason: reason,
        });
        await loadFlatData();
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Could not reject transaction.'
        );
      }
    },
    [loadFlatData]
  );

  const pendingApprovalsCount = useMemo(() => {
    if (role === 'MEMBER') return 0;
    return transactions.filter((t) => {
      if (t.status !== 'PENDING' || t.user_id === currentUserId) return false;
      if (role === 'SUPER_ADMIN') return t.author?.role === 'ADMIN';
      return t.author?.role === 'MEMBER' || t.author?.role === 'SUPER_ADMIN';
    }).length;
  }, [transactions, role, currentUserId]);

  const currentTab: AppTab =
    role === 'MEMBER' && activeTab === 'APPROVALS' ? 'HOME' : activeTab;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.centerColumn}>
        {currentTab === 'HOME' && (
          <HomeScreen
            role={role}
            currentUserId={currentUserId}
            memberCount={profiles.length}
            transactions={transactions}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadFlatData()}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
        {currentTab === 'MEMBERS' && (
          <MembersScreen
            profiles={profiles}
            transactions={transactions}
            currentUserId={currentUserId}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadFlatData()}
          />
        )}
        {currentTab === 'APPROVALS' && role !== 'MEMBER' && (
          <ApprovalsScreen
            role={role}
            currentUserId={currentUserId}
            transactions={transactions}
            loading={loadingData}
            error={dataError}
            onRefresh={() => void loadFlatData()}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        )}
        {currentTab === 'PROFILE' && <ProfileScreen role={role} />}
      </View>

      <FlatPoolBottomBar
        activeTab={currentTab}
        role={role}
        pendingApprovalsCount={pendingApprovalsCount}
        onSelectTab={setActiveTab}
        onQuickAddClick={() => setIsQuickAddOpen(true)}
      />

      <QuickAddModal
        visible={isQuickAddOpen}
        userId={currentUserId}
        onDismiss={() => setIsQuickAddOpen(false)}
        onSubmitted={loadFlatData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXxl,
    gap: 12,
  },
  retryButton: {
    width: '100%',
    maxWidth: 260,
    height: 48,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  retryText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
  secondaryButton: {
    width: '100%',
    maxWidth: 260,
    height: 48,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
});
