import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EditorialPillToggle,
  EditorialTextField,
} from '../components/FlatPoolComponents';
import {
  createContriTransaction,
  createExpenseTransaction,
  uploadReceiptImage,
} from '../lib/transactions';
import { Colors, Tokens, Typography } from '../theme/theme';
import type { PaymentSource } from '../types/database';

type QuickAddMode = 'ADD_EXPENSE' | 'ADD_CONTRI';

interface SelectedReceipt {
  uri: string;
  base64?: string | null;
}

interface QuickAddModalProps {
  visible: boolean;
  communityId: string;
  cycleId: string | null;
  userId: string;
  initialMode?: QuickAddMode;
  initialAmount?: string;
  onDismiss: () => void;
  onSubmitted: () => Promise<void>;
}

export function QuickAddModal({
  visible,
  communityId,
  cycleId,
  userId,
  initialMode = 'ADD_EXPENSE',
  initialAmount = '',
  onDismiss,
  onSubmitted,
}: QuickAddModalProps) {
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<QuickAddMode>('ADD_EXPENSE');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [paymentSource, setPaymentSource] =
    useState<PaymentSource>('CONTRI_POOL');
  const [receipt, setReceipt] = useState<SelectedReceipt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setMode(initialMode);
      setAmountText(initialAmount);
      setNote('');
      setPaymentSource('CONTRI_POOL');
      setReceipt(null);
      setErrorMsg(null);
      setSubmitting(false);
    }
  }, [visible, initialMode, initialAmount]);

  const handleModeChange = (nextMode: QuickAddMode) => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const handleTakePhoto = async () => {
    setErrorMsg(null);
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setErrorMsg('Camera permission is needed to take a receipt photo.');
          return;
        }
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setReceipt({
          uri: result.assets[0].uri,
          base64: result.assets[0].base64,
        });
      }
    } catch {
      setErrorMsg(
        Platform.OS === 'web'
          ? 'Camera unavailable in this browser. Use Upload instead.'
          : 'Could not open camera.'
      );
    }
  };

  const handlePickImage = async () => {
    setErrorMsg(null);
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setErrorMsg('Gallery permission is needed to upload a receipt.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setReceipt({
          uri: result.assets[0].uri,
          base64: result.assets[0].base64,
        });
      }
    } catch {
      setErrorMsg('Could not open photo library.');
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const parsedAmount = Number(amountText);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter an amount greater than ₹0.');
      return;
    }

    if (mode === 'ADD_EXPENSE' && note.trim().length === 0) {
      setErrorMsg('Please enter an item or note for this expense.');
      return;
    }

    if (!cycleId) {
      setErrorMsg('No active billing cycle found.');
      return;
    }

    setSubmitting(true);
    try {
      let receiptUrl: string | null = null;
      if (receipt) {
        receiptUrl = await uploadReceiptImage({
          userId,
          uri: receipt.uri,
          base64: receipt.base64,
        });
      }

      if (mode === 'ADD_EXPENSE') {
        await createExpenseTransaction({
          communityId,
          cycleId,
          userId,
          amount: parsedAmount,
          note,
          paymentSource,
          receiptUrl,
        });
      } else {
        await createContriTransaction({
          communityId,
          cycleId,
          userId,
          amount: parsedAmount,
          note,
          receiptUrl,
        });
      }
      await onSubmitted();
      onDismiss();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit transaction.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onDismiss}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable
          style={styles.backdropTouch}
          onPress={submitting ? undefined : onDismiss}
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <View style={styles.headerBar}>
            <View style={styles.headerSpacer} />
            <View style={styles.handleBar} />
            <Pressable
              onPress={onDismiss}
              disabled={submitting}
              accessibilityLabel="Close"
              style={styles.closeButton}
            >
              <Ionicons name="close" size={20} color={Colors.deepEspresso} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <EditorialPillToggle<QuickAddMode>
              options={['ADD_EXPENSE', 'ADD_CONTRI']}
              selectedOption={mode}
              labelProvider={(m) =>
                m === 'ADD_EXPENSE' ? 'Add Expense' : 'Add Contri'
              }
              onSelect={handleModeChange}
              containerColor={Colors.softSand}
              selectedFillColor={Colors.warmTerracotta}
              selectedTextColor={Colors.lightPeachCream}
            />

            <EditorialTextField
              value={amountText}
              onChangeText={(txt) =>
                setAmountText(txt.replace(/[^0-9.]/g, '').slice(0, 9))
              }
              label="Amount (₹)"
              placeholder="0"
              leadingText="₹ "
              keyboardType="numeric"
              editable={!submitting}
            />

            {mode === 'ADD_EXPENSE' ? (
              <>
                <EditorialTextField
                  value={note}
                  onChangeText={setNote}
                  label="Item / Note"
                  placeholder="e.g. Milk, vegetables, Wi-Fi bill"
                  editable={!submitting}
                />

                <View style={{ gap: 6 }}>
                  <Text style={[Typography.labelMedium, { marginLeft: 4 }]}>
                    Source
                  </Text>
                  <EditorialPillToggle<PaymentSource>
                    options={['CONTRI_POOL', 'OWN_MONEY']}
                    selectedOption={paymentSource}
                    labelProvider={(s) =>
                      s === 'CONTRI_POOL' ? 'Contri Pool' : 'Own Money'
                    }
                    onSelect={setPaymentSource}
                    containerColor={Colors.softSand}
                    selectedFillColor={Colors.lightPeachCream}
                  />
                </View>
              </>
            ) : (
              <EditorialTextField
                value={note}
                onChangeText={setNote}
                label="Note (Optional)"
                placeholder="Monthly Contri"
                editable={!submitting}
              />
            )}

            {/* Receipt Photo (Optional) */}
            <View style={{ gap: 8 }}>
              <Text style={[Typography.labelMedium, { marginLeft: 4 }]}>
                Receipt Photo (Optional)
              </Text>

              {receipt ? (
                <View style={styles.previewRow}>
                  <View style={styles.thumbWrap}>
                    <Image
                      source={{ uri: receipt.uri }}
                      style={styles.thumbImage}
                      resizeMode="cover"
                    />
                    <Pressable
                      onPress={() => setReceipt(null)}
                      disabled={submitting}
                      accessibilityLabel="Remove receipt photo"
                      style={styles.thumbRemoveBtn}
                    >
                      <Ionicons
                        name="close"
                        size={14}
                        color={Colors.creamWhite}
                      />
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.receiptActionRow}>
                  <Pressable
                    onPress={() => void handleTakePhoto()}
                    disabled={submitting}
                    style={({ pressed }) => [
                      styles.receiptPillBtn,
                      pressed && !submitting && { opacity: 0.85 },
                    ]}
                  >
                    <Ionicons
                      name="camera-outline"
                      size={17}
                      color={Colors.deepEspresso}
                    />
                    <Text style={styles.receiptPillText}>Take Photo</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => void handlePickImage()}
                    disabled={submitting}
                    style={({ pressed }) => [
                      styles.receiptPillBtn,
                      pressed && !submitting && { opacity: 0.85 },
                    ]}
                  >
                    <Ionicons
                      name="image-outline"
                      size={17}
                      color={Colors.deepEspresso}
                    />
                    <Text style={styles.receiptPillText}>Upload</Text>
                  </Pressable>
                </View>
              )}
            </View>

            {errorMsg && (
              <Text style={[Typography.bodySmall, styles.errorText]}>
                {errorMsg}
              </Text>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitButton,
                {
                  backgroundColor:
                    mode === 'ADD_EXPENSE'
                      ? Colors.warmTerracotta
                      : Colors.oliveSage,
                },
                pressed && !submitting && { opacity: 0.9 },
                submitting && { opacity: 0.75 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.creamWhite} />
              ) : (
                <Text style={styles.submitButtonText}>Submit</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(74, 53, 37, 0.35)',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.paperCream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: Tokens.borderWidth,
    borderLeftWidth: Tokens.borderWidth,
    borderRightWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    maxHeight: '88%',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Tokens.spaceXl,
    paddingTop: 12,
    paddingBottom: 6,
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.deepEspresso,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetContent: {
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceMd,
    gap: Tokens.spaceLg,
  },
  receiptActionRow: {
    flexDirection: 'row',
    gap: Tokens.spaceSm,
  },
  receiptPillBtn: {
    flex: 1,
    height: 44,
    borderRadius: Tokens.pillRadius,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  receiptPillText: {
    ...Typography.labelMedium,
    fontWeight: '700',
    color: Colors.deepEspresso,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbWrap: {
    position: 'relative',
    width: 82,
    height: 82,
  },
  thumbImage: {
    width: 82,
    height: 82,
    borderRadius: 14,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    backgroundColor: Colors.softSand,
  },
  thumbRemoveBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.deepEspresso,
    borderWidth: 1.5,
    borderColor: Colors.paperCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: Colors.rustAccent,
    fontWeight: '600',
    marginLeft: 4,
  },
  submitButton: {
    height: 52,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    ...Typography.labelLarge,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
});
