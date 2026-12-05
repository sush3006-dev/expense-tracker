import { normalizeBillingCycle } from './community';
import { supabase } from './supabase';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  MemberCycleDueRow,
  PaymentSource,
  ProfileRow,
  TransactionWithAuthor,
  UserRole,
} from '../types/database';
import {
  computeFlatFinancialSummary,
  isEffectivelyApproved,
} from '../utils/finance';

const TRANSACTION_COLUMNS =
  'id, community_id, cycle_id, user_id, type, payment_source, amount, note, status, auto_approve_at, freeze_reason, rejection_reason, receipt_url, reviewed_by, reviewed_at, created_at';
const MEMBER_COLUMNS =
  'id, community_id, user_id, role, status, created_at';
const CYCLE_COLUMNS =
  'id, community_id, label, cycle_month, base_contri_amount, status, created_at, closed_at';
const DUE_COLUMNS =
  'id, cycle_id, community_id, user_id, base_contri, previous_own_spent, due_amount, notified_at, is_dismissed';

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = globalThis.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function normalizeDue(row: MemberCycleDueRow): MemberCycleDueRow {
  return {
    ...row,
    base_contri: Number(row.base_contri ?? 0),
    previous_own_spent: Number(row.previous_own_spent ?? 0),
    due_amount: Number(row.due_amount ?? 0),
  };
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

export async function fetchCommunityData(communityId: string): Promise<{
  transactions: TransactionWithAuthor[];
  members: CommunityMemberWithProfile[];
  cycles: BillingCycleRow[];
  dues: MemberCycleDueRow[];
}> {
  const [txRes, membersRes, profilesRes, cyclesRes, duesRes] =
    await Promise.all([
      supabase
        .from('transactions')
        .select(TRANSACTION_COLUMNS)
        .eq('community_id', communityId)
        .order('created_at', { ascending: false }),
      supabase
        .from('community_members')
        .select(MEMBER_COLUMNS)
        .eq('community_id', communityId)
        .order('created_at', { ascending: true }),
      supabase.from('profiles').select('id, full_name, email, created_at'),
      supabase
        .from('billing_cycles')
        .select(CYCLE_COLUMNS)
        .eq('community_id', communityId)
        .order('created_at', { ascending: false }),
      supabase
        .from('member_cycle_dues')
        .select(DUE_COLUMNS)
        .eq('community_id', communityId),
    ]);

  if (txRes.error) throw txRes.error;
  if (membersRes.error) throw membersRes.error;
  if (profilesRes.error) throw profilesRes.error;
  if (cyclesRes.error) throw cyclesRes.error;
  if (duesRes.error) throw duesRes.error;

  const profileMap = new Map<string, ProfileRow>();
  for (const p of profilesRes.data ?? []) {
    profileMap.set(p.id, p);
  }

  const communityRoleMap = new Map<string, UserRole>();
  const members: CommunityMemberWithProfile[] = (membersRes.data ?? []).map(
    (cm) => {
      if (cm.status === 'ACTIVE') {
        communityRoleMap.set(cm.user_id, cm.role);
      } else if (!communityRoleMap.has(cm.user_id)) {
        communityRoleMap.set(cm.user_id, cm.role);
      }
      const p = profileMap.get(cm.user_id);
      return {
        ...cm,
        profile: p
          ? {
              id: p.id,
              full_name: p.full_name,
              email: p.email,
            }
          : null,
      };
    }
  );

  const transactions: TransactionWithAuthor[] = (txRes.data ?? []).map((tx) => {
    const authorProfile = profileMap.get(tx.user_id) ?? null;
    const authorRole = communityRoleMap.get(tx.user_id) ?? 'MEMBER';
    const reviewerProfile = tx.reviewed_by
      ? profileMap.get(tx.reviewed_by) ?? null
      : null;

    return {
      ...tx,
      amount: Number(tx.amount),
      author: authorProfile
        ? {
            id: authorProfile.id,
            full_name: authorProfile.full_name,
            email: authorProfile.email,
            role: authorRole,
          }
        : null,
      reviewer: reviewerProfile
        ? {
            id: reviewerProfile.id,
            full_name: reviewerProfile.full_name,
            email: reviewerProfile.email,
          }
        : null,
    };
  });

  const cycles = (cyclesRes.data ?? []).map(normalizeBillingCycle);
  const dues = (duesRes.data ?? []).map(normalizeDue);

  return { transactions, members, cycles, dues };
}

export async function createExpenseTransaction(params: {
  communityId: string;
  cycleId: string;
  userId: string;
  amount: number;
  note: string;
  paymentSource: PaymentSource;
  receiptUrl?: string | null;
}) {
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      community_id: params.communityId,
      cycle_id: params.cycleId,
      user_id: params.userId,
      type: 'EXPENSE',
      payment_source: params.paymentSource,
      amount: params.amount,
      note: params.note.trim(),
      receipt_url: params.receiptUrl ?? null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function createContriTransaction(params: {
  communityId: string;
  cycleId: string;
  userId: string;
  amount: number;
  note?: string;
  receiptUrl?: string | null;
}) {
  const cleanNote = params.note?.trim() || 'Monthly Contri';
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      community_id: params.communityId,
      cycle_id: params.cycleId,
      user_id: params.userId,
      type: 'CONTRI',
      payment_source: null,
      amount: params.amount,
      note: cleanNote,
      receipt_url: params.receiptUrl ?? null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function reviewMemberTransaction(params: {
  transactionId: string;
  decision: 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  reviewerId?: string;
}) {
  let reviewerId = params.reviewerId;
  if (!reviewerId) {
    const { data: userData } = await supabase.auth.getUser();
    reviewerId = userData.user?.id;
  }

  const trimmedReason =
    params.decision === 'REJECTED' ? (params.rejectionReason ?? '').trim() : null;

  if (params.decision === 'REJECTED' && !trimmedReason) {
    throw new Error('Please enter a rejection reason.');
  }

  const { data, error } = await supabase
    .from('transactions')
    .update({
      status: params.decision,
      rejection_reason: trimmedReason,
      reviewed_by: reviewerId ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', params.transactionId)
    .eq('status', 'PENDING')
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function reviewAdminTransaction(params: {
  transactionId: string;
  decision: 'APPROVED' | 'FROZEN';
  freezeReason?: string;
  reviewerId?: string;
}) {
  let reviewerId = params.reviewerId;
  if (!reviewerId) {
    const { data: userData } = await supabase.auth.getUser();
    reviewerId = userData.user?.id;
  }

  const trimmedFreezeReason =
    params.decision === 'FROZEN' ? (params.freezeReason ?? '').trim() : null;

  if (params.decision === 'FROZEN' && !trimmedFreezeReason) {
    throw new Error('Please enter a reason to freeze this transaction.');
  }

  const { data, error } = await supabase
    .from('transactions')
    .update({
      status: params.decision,
      freeze_reason: trimmedFreezeReason,
      reviewed_by: reviewerId ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', params.transactionId)
    .in('status', ['REVIEW_WINDOW', 'FROZEN'])
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function cancelOwnTransaction(params: {
  transactionId: string;
  userId: string;
}) {
  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', params.transactionId)
    .eq('user_id', params.userId)
    .in('status', ['PENDING', 'FROZEN'])
    .select('id');

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error(
      'Could not cancel request. It may have already been finalized.'
    );
  }
}

export interface MemberOwnMoneyDetails {
  member: CommunityMemberWithProfile | null;
  ownMoneyTransactions: TransactionWithAuthor[];
  totalOwnMoneySpent: number;
  approvedContriAmount: number;
  cycleBaseContriAmount: number;
  memberDue: MemberCycleDueRow | null;
  perPersonShare: number;
}

export async function fetchMemberOwnMoneyDetails(params: {
  communityId: string;
  cycleId: string | null;
  userId: string;
}): Promise<MemberOwnMoneyDetails> {
  const nowMs = Date.now();

  const ownTxQuery = supabase
    .from('transactions')
    .select(TRANSACTION_COLUMNS)
    .eq('community_id', params.communityId)
    .eq('user_id', params.userId)
    .eq('type', 'EXPENSE')
    .eq('payment_source', 'OWN_MONEY')
    .in('status', ['APPROVED', 'REVIEW_WINDOW'])
    .order('created_at', { ascending: false });

  const allTxQuery = supabase
    .from('transactions')
    .select(TRANSACTION_COLUMNS)
    .eq('community_id', params.communityId)
    .in('status', ['APPROVED', 'REVIEW_WINDOW']);

  if (params.cycleId) {
    ownTxQuery.eq('cycle_id', params.cycleId);
    allTxQuery.eq('cycle_id', params.cycleId);
  }

  const [
    ownTxRes,
    allCycleTxRes,
    membersRes,
    profilesRes,
    communityRes,
    cycleRes,
    dueRes,
  ] = await Promise.all([
    ownTxQuery,
    allTxQuery,
    supabase
      .from('community_members')
      .select(MEMBER_COLUMNS)
      .eq('community_id', params.communityId)
      .eq('status', 'ACTIVE'),
    supabase.from('profiles').select('id, full_name, email, created_at'),
    supabase
      .from('communities')
      .select('monthly_contri_amount')
      .eq('id', params.communityId)
      .maybeSingle(),
    params.cycleId
      ? supabase
          .from('billing_cycles')
          .select('base_contri_amount')
          .eq('id', params.cycleId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    params.cycleId
      ? supabase
          .from('member_cycle_dues')
          .select(DUE_COLUMNS)
          .eq('cycle_id', params.cycleId)
          .eq('user_id', params.userId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (ownTxRes.error) throw ownTxRes.error;
  if (allCycleTxRes.error) throw allCycleTxRes.error;
  if (membersRes.error) throw membersRes.error;
  if (profilesRes.error) throw profilesRes.error;
  if (communityRes.error) throw communityRes.error;
  if (cycleRes.error) throw cycleRes.error;
  if (dueRes.error) throw dueRes.error;

  const profileMap = new Map<string, ProfileRow>();
  for (const p of profilesRes.data ?? []) {
    profileMap.set(p.id, p);
  }

  const activeMembers = membersRes.data ?? [];
  const roleMap = new Map<string, UserRole>();
  for (const m of activeMembers) {
    roleMap.set(m.user_id, m.role);
  }

  const memberRow =
    activeMembers.find((m) => m.user_id === params.userId) ?? null;
  const memberProfile = memberRow
    ? profileMap.get(memberRow.user_id) ?? null
    : null;
  const member: CommunityMemberWithProfile | null = memberRow
    ? {
        ...memberRow,
        profile: memberProfile
          ? {
              id: memberProfile.id,
              full_name: memberProfile.full_name,
              email: memberProfile.email,
            }
          : null,
      }
    : null;

  const mapTx = (
    tx: NonNullable<typeof ownTxRes.data>[number]
  ): TransactionWithAuthor => {
    const authorProfile = profileMap.get(tx.user_id) ?? null;
    const reviewerProfile = tx.reviewed_by
      ? profileMap.get(tx.reviewed_by) ?? null
      : null;
    return {
      ...tx,
      amount: Number(tx.amount),
      author: authorProfile
        ? {
            id: authorProfile.id,
            full_name: authorProfile.full_name,
            email: authorProfile.email,
            role: roleMap.get(tx.user_id) ?? 'MEMBER',
          }
        : null,
      reviewer: reviewerProfile
        ? {
            id: reviewerProfile.id,
            full_name: reviewerProfile.full_name,
            email: reviewerProfile.email,
          }
        : null,
    };
  };

  const ownMoneyTransactions = (ownTxRes.data ?? [])
    .map(mapTx)
    .filter((tx) => isEffectivelyApproved(tx, nowMs));

  const totalOwnMoneySpent = ownMoneyTransactions.reduce(
    (sum, tx) => sum + tx.amount,
    0
  );

  const allCycleTransactions = (allCycleTxRes.data ?? []).map(mapTx);
  const summary = computeFlatFinancialSummary(
    allCycleTransactions,
    activeMembers.length,
    nowMs
  );

  const approvedContriAmount = allCycleTransactions
    .filter(
      (tx) =>
        tx.user_id === params.userId &&
        tx.type === 'CONTRI' &&
        isEffectivelyApproved(tx, nowMs)
    )
    .reduce((sum, tx) => sum + tx.amount, 0);

  const cycleBaseContriAmount =
    cycleRes.data != null
      ? Number(cycleRes.data.base_contri_amount ?? 0)
      : Number(communityRes.data?.monthly_contri_amount ?? 0);

  return {
    member,
    ownMoneyTransactions,
    totalOwnMoneySpent,
    approvedContriAmount,
    cycleBaseContriAmount,
    memberDue: dueRes.data ? normalizeDue(dueRes.data) : null,
    perPersonShare: summary.perPersonShare,
  };
}
