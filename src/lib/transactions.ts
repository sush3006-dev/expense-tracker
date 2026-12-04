import { supabase } from './supabase';
import type {
  PaymentSource,
  ProfileRow,
  TransactionWithAuthor,
} from '../types/database';

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = globalThis.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function uploadReceiptImage(params: {
  userId: string;
  uri: string;
  base64?: string | null;
}): Promise<string> {
  const filePath = `${params.userId}/${Date.now()}.jpg`;

  let body: ArrayBuffer | Uint8Array;
  if (params.base64) {
    body = decodeBase64ToUint8Array(params.base64);
  } else {
    const response = await fetch(params.uri);
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error('Selected image could not be read.');
    }
    body = buffer;
  }

  const { error: uploadError } = await supabase.storage
    .from('receipts')
    .upload(filePath, body, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function fetchFlatData(): Promise<{
  transactions: TransactionWithAuthor[];
  profiles: ProfileRow[];
}> {
  const [txRes, profilesRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, full_name, email, role, created_at')
      .order('created_at', { ascending: true }),
  ]);

  if (txRes.error) throw txRes.error;
  if (profilesRes.error) throw profilesRes.error;

  const profiles = profilesRes.data ?? [];
  const profileMap = new Map<string, ProfileRow>();
  for (const p of profiles) {
    profileMap.set(p.id, p);
  }

  const transactions: TransactionWithAuthor[] = (txRes.data ?? []).map((tx) => {
    const author = profileMap.get(tx.user_id) ?? null;
    return {
      ...tx,
      amount: Number(tx.amount),
      author: author
        ? {
            id: author.id,
            full_name: author.full_name,
            email: author.email,
            role: author.role,
          }
        : null,
    };
  });

  return { transactions, profiles };
}

export async function createExpenseTransaction(params: {
  userId: string;
  amount: number;
  note: string;
  paymentSource: PaymentSource;
  receiptUrl?: string | null;
}) {
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: params.userId,
      type: 'EXPENSE',
      payment_source: params.paymentSource,
      amount: params.amount,
      note: params.note.trim(),
      receipt_url: params.receiptUrl ?? null,
      status: 'PENDING',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function createContriTransaction(params: {
  userId: string;
  amount: number;
  note?: string;
  receiptUrl?: string | null;
}) {
  const cleanNote = params.note?.trim() || 'Monthly Contri';
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: params.userId,
      type: 'CONTRI',
      payment_source: null,
      amount: params.amount,
      note: cleanNote,
      receipt_url: params.receiptUrl ?? null,
      status: 'PENDING',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function reviewTransaction(params: {
  transactionId: string;
  decision: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
}) {
  const { data, error } = await supabase
    .from('transactions')
    .update({
      status: params.decision,
      rejection_reason:
        params.decision === 'REJECTED'
          ? (params.rejectionReason ?? '').trim()
          : null,
    })
    .eq('id', params.transactionId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
