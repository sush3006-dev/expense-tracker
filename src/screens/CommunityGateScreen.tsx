import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
  EditorialPillToggle,
  EditorialTextField,
  MinimalFlatLineArt,
  PaperCard,
  StatusPillBadge,
} from '../components/FlatPoolComponents';
import { useAuth } from '../context/AuthContext';
import { createCommunity, joinCommunityByCode } from '../lib/community';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { CommunityMembershipWithCommunity } from '../types/database';
import { getErrorMessage } from '../utils/format';

type GateMode = 'CREATE' | 'JOIN';

export function CommunityGateScreen() {
  const { session, profile, membership, setMembershipState, signOut } =
    useAuth();

  const [mode, setMode] = useState<GateMode>('JOIN');
  const [flatName, setFlatName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdMembership, setCreatedMembership] =
    useState<CommunityMembershipWithCommunity | null>(null);
  const [copied, setCopied] = useState(false);

  const userId = profile?.id ?? session?.user.id ?? '';
  const wasRejected = membership?.status === 'REJECTED';

  const handleModeChange = (next: GateMode) => {
    setMode(next);
    setErrorMsg(null);
  };

  const handleCreate = async () => {
    if (!userId || busy) return;
    const trimmedName = flatName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Please enter a flat name (at least 2 characters).');
      return;
    }

    setErrorMsg(null);
    setBusy(true);
    try {
      const result = await createCommunity({
        name: trimmedName,
        userId,
      });
      setCreatedMembership(result);
    } catch (err) {
      console.error('[CommunityGate] Create community failed:', err);
      setErrorMsg(getErrorMessage(err, 'Could not create community.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    const code = createdMembership?.community?.invite_code;
    if (!code) return;
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEnterDashboard = () => {
    if (createdMembership) {
      setMembershipState(createdMembership);
    }
  };

  const handleJoin = async () => {
    if (!userId || busy) return;
    const cleanCode = inviteCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setErrorMsg('Enter a valid 6-character invite code (letters & numbers).');
      return;
    }

    setErrorMsg(null);
    setBusy(true);
    try {
      const joined = await joinCommunityByCode({
        inviteCode: cleanCode,
        userId,
      });
      setMembershipState(joined);
    } catch (err) {
      console.error('[CommunityGate] Join community failed:', err);
      setErrorMsg(getErrorMessage(err, 'Could not join community.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.centerColumn}>
            <View style={styles.heroBlock}>
              <MinimalFlatLineArt width={140} height={122} />
              <Text style={Typography.headlineSmall}>Set Up Your Flat</Text>
              <Text
                style={[
                  Typography.bodyMedium,
                  { color: Colors.espressoMuted, textAlign: 'center' },
                ]}
              >
                Create a new flat as Admin or join an existing flat with a
                6-character invite code.
              </Text>
            </View>

            {wasRejected && !createdMembership && (
              <PaperCard
                containerColor={Colors.rustSoft}
                padding={Tokens.spaceMd}
              >
                <Text
                  style={[
                    Typography.bodySmall,
                    { color: Colors.rustAccent, fontWeight: '600' },
                  ]}
                >
                  Your previous request to join{' '}
                  {membership?.community?.name || 'that flat'} was declined. You
                  can create a new flat or enter another invite code below.
                </Text>
              </PaperCard>
            )}

            {createdMembership ? (
              <PaperCard containerColor={Colors.lightPeachCream}>
                <View style={styles.createdBlock}>
                  <StatusPillBadge
                    text="Community Created · Admin"
                    containerColor={Colors.oliveSoft}
                  />
                  <Text style={Typography.titleLarge}>
                    {createdMembership.community?.name}
                  </Text>
                  <Text
                    style={[
                      Typography.bodySmall,
                      { color: Colors.espressoMuted, textAlign: 'center' },
                    ]}
                  >
                    Share this 6-character invite code with your flatmates so
                    they can request to join:
                  </Text>

                  <View style={styles.codeBox}>
                    <Text style={styles.codeText}>
                      {createdMembership.community?.invite_code}
                    </Text>
                    <Pressable
                      onPress={() => void handleCopyCode()}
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

                  <EditorialPillButton
                    text="Enter Dashboard"
                    onPress={handleEnterDashboard}
                    variant="PRIMARY_TERRACOTTA"
                    leadingIcon="arrow-forward"
                    style={{ width: '100%' }}
                  />
                </View>
              </PaperCard>
            ) : (
              <PaperCard containerColor={Colors.lightPeachCream}>
                <View style={styles.cardInner}>
                  <EditorialPillToggle<GateMode>
                    options={['JOIN', 'CREATE']}
                    selectedOption={mode}
                    labelProvider={(m) =>
                      m === 'JOIN' ? 'Join Community' : 'Create Community'
                    }
                    onSelect={handleModeChange}
                    containerColor={Colors.softSand}
                    selectedFillColor={Colors.warmTerracotta}
                    selectedTextColor={Colors.creamWhite}
                  />

                  {mode === 'CREATE' ? (
                    <>
                      <EditorialTextField
                        value={flatName}
                        onChangeText={(txt) => {
                          setFlatName(txt);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        label="Flat / Community Name"
                        placeholder="e.g. Sunshine Apt 402"
                        autoCapitalize="words"
                        editable={!busy}
                        maxLength={50}
                      />
                      <Text
                        style={[
                          Typography.bodySmall,
                          { color: Colors.espressoMuted },
                        ]}
                      >
                        You will be added as the Admin and receive a unique
                        6-character invite code.
                      </Text>
                      {errorMsg && (
                        <Text style={[Typography.bodySmall, styles.errorText]}>
                          {errorMsg}
                        </Text>
                      )}
                      <EditorialPillButton
                        text={busy ? 'Creating...' : 'Create Community'}
                        onPress={() => void handleCreate()}
                        variant="PRIMARY_TERRACOTTA"
                        loading={busy}
                        enabled={!busy}
                      />
                    </>
                  ) : (
                    <>
                      <EditorialTextField
                        value={inviteCode}
                        onChangeText={(txt) => {
                          setInviteCode(
                            txt.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)
                          );
                          if (errorMsg) setErrorMsg(null);
                        }}
                        label="6-Character Invite Code"
                        placeholder="e.g. A7K9P2"
                        autoCapitalize="characters"
                        editable={!busy}
                        maxLength={6}
                      />
                      <Text
                        style={[
                          Typography.bodySmall,
                          { color: Colors.espressoMuted },
                        ]}
                      >
                        Ask your flat Admin for the 6-character code. Your
                        request will be sent for approval.
                      </Text>
                      {errorMsg && (
                        <Text style={[Typography.bodySmall, styles.errorText]}>
                          {errorMsg}
                        </Text>
                      )}
                      <EditorialPillButton
                        text={busy ? 'Requesting...' : 'Request to Join'}
                        onPress={() => void handleJoin()}
                        variant="POSITIVE_OLIVE"
                        loading={busy}
                        enabled={!busy}
                      />
                    </>
                  )}
                </View>
              </PaperCard>
            )}

            <Pressable
              onPress={() => void signOut()}
              disabled={busy}
              style={styles.signOutLink}
            >
              <Text
                style={[
                  Typography.labelMedium,
                  { color: Colors.espressoMuted, textDecorationLine: 'underline' },
                ]}
              >
                Sign out ({profile?.email || session?.user.email || 'Account'})
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.paperCream,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceXxl,
  },
  centerColumn: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: Tokens.spaceLg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: 8,
  },
  cardInner: {
    gap: Tokens.spaceMd,
  },
  createdBlock: {
    alignItems: 'center',
    gap: Tokens.spaceMd,
  },
  codeBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.softSand,
    borderRadius: Tokens.tileRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  codeText: {
    fontFamily: 'Nunito',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 4,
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
    paddingVertical: 6,
  },
  copyText: {
    ...Typography.labelMedium,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
  },
  signOutLink: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
});
