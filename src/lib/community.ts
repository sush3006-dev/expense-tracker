import { supabase } from './supabase';
import type {
  BillingCycleRow,
  CommunityMemberRow,
  CommunityMembershipWithCommunity,
  CommunityRow,
} from '../types/database';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const COMMUNITY_COLUMNS =
  'id, name, invite_code, monthly_contri_amount, created_by, created_at';
const MEMBER_COLUMNS =
  'id, community_id, user_id, role, status, created_at';

function normalizeCommunity(row: CommunityRow): CommunityRow {
  return {
    ...row,
    monthly_contri_amount: Number(row.monthly_contri_amount ?? 0),
  };
}

export function getCurrentCalendarMonthStart(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

export function getCurrentCalendarMonthLabel(now: Date = new Date()): string {
  return `${SHORT_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

export function resolveCycleMonthStart(
  cycle: Pick<BillingCycleRow, 'cycle_month' | 'label' | 'created_at'>
): string {
  if (cycle.cycle_month && /^\d{4}-\d{2}-\d{2}/.test(cycle.cycle_month)) {
    return `${cycle.cycle_month.slice(0, 7)}-01`;
  }
  const match = cycle.label?.trim().match(/^([A-Za-z]{3})\s+(\d{4})$/);
  if (match) {
    const monthIdx = SHORT_MONTHS.findIndex(
      (m) => m.toLowerCase() === match[1].toLowerCase()
    );
    const year = Number(match[2]);
    if (monthIdx >= 0 && Number.isFinite(year)) {
      return `${year}-${String(monthIdx + 1).padStart(2, '0')}-01`;
    }
  }
  const created = new Date(cycle.created_at);
  if (!Number.isNaN(created.getTime())) {
    return getCurrentCalendarMonthStart(created);
  }
  return getCurrentCalendarMonthStart();
}

export function canRolloverToCurrentMonth(
  activeCycle: BillingCycleRow | null,
  now: Date = new Date()
): boolean {
  if (!activeCycle) return true;
  const activeMonth = resolveCycleMonthStart(activeCycle);
  const currentMonth = getCurrentCalendarMonthStart(now);
  return activeMonth < currentMonth;
}

export function getNextRolloverOpenDateLabel(
  activeCycle: BillingCycleRow | null,
  now: Date = new Date()
): string {
  const baseMonth = activeCycle
    ? resolveCycleMonthStart(activeCycle)
    : getCurrentCalendarMonthStart(now);
  const [yStr, mStr] = baseMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx)) {
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return `${SHORT_MONTHS[next.getMonth()]} 1, ${next.getFullYear()}`;
  }
  const next = new Date(year, monthIdx + 1, 1);
  return `${SHORT_MONTHS[next.getMonth()]} 1, ${next.getFullYear()}`;
}

export function normalizeBillingCycle(row: BillingCycleRow): BillingCycleRow {
  return {
    ...row,
    cycle_month: resolveCycleMonthStart(row),
    base_contri_amount: Number(row.base_contri_amount ?? 0),
  };
}

export function suggestNextMonthLabel(currentLabel?: string | null): string {
  if (currentLabel) {
    const match = currentLabel.trim().match(/^([A-Za-z]{3})\s+(\d{4})$/);
    if (match) {
      const monthIdx = SHORT_MONTHS.findIndex(
        (m) => m.toLowerCase() === match[1].toLowerCase()
      );
      const year = Number(match[2]);
      if (monthIdx >= 0 && Number.isFinite(year)) {
        const nextIdx = (monthIdx + 1) % 12;
        const nextYear = monthIdx === 11 ? year + 1 : year;
        return `${SHORT_MONTHS[nextIdx]} ${nextYear}`;
      }
    }
  }
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${SHORT_MONTHS[next.getMonth()]} ${next.getFullYear()}`;
}

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * INVITE_ALPHABET.length);
    code += INVITE_ALPHABET[idx];
  }
  return code;
}

export async function fetchCommunityById(
  communityId: string
): Promise<CommunityRow | null> {
  const { data, error } = await supabase
    .from('communities')
    .select(COMMUNITY_COLUMNS)
    .eq('id', communityId)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeCommunity(data) : null;
}

export async function fetchCurrentUserMembership(
  userId: string
): Promise<CommunityMembershipWithCommunity | null> {
  const { data: rows, error } = await supabase
    .from('community_members')
    .select(MEMBER_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!rows || rows.length === 0) return null;

  const selected =
    rows.find((r) => r.status === 'ACTIVE') ??
    rows.find((r) => r.status === 'PENDING') ??
    rows[0];

  const community = await fetchCommunityById(selected.community_id);

  return {
    ...selected,
    community,
  };
}

export async function createCommunity(params: {
  name: string;
  userId: string;
}): Promise<CommunityMembershipWithCommunity> {
  const trimmedName = params.name.trim();
  if (!trimmedName) {
    throw new Error('Please enter a flat or community name.');
  }

  let createdCommunity: CommunityRow | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const inviteCode = generateInviteCode();
    const { data, error } = await supabase
      .from('communities')
      .insert({
        name: trimmedName,
        invite_code: inviteCode,
        monthly_contri_amount: 0,
        created_by: params.userId,
      })
      .select('*')
      .single();

    if (!error && data) {
      createdCommunity = normalizeCommunity(data);
      break;
    }

    if (error?.code === '23505') {
      lastError = error;
      continue;
    }
    throw error;
  }

  if (!createdCommunity) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Could not generate a unique invite code. Please try again.');
  }

  const { data: memberRow, error: memberError } = await supabase
    .from('community_members')
    .insert({
      community_id: createdCommunity.id,
      user_id: params.userId,
      role: 'ADMIN',
      status: 'ACTIVE',
    })
    .select('*')
    .single();

  if (memberError) {
    throw memberError;
  }

  return {
    ...memberRow,
    community: createdCommunity,
  };
}

export async function joinCommunityByCode(params: {
  inviteCode: string;
  userId: string;
}): Promise<CommunityMembershipWithCommunity> {
  const normalized = params.inviteCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(normalized)) {
    throw new Error('Invite code must be 6 letters or numbers.');
  }

  const { data: found, error: lookupError } = await supabase.rpc(
    'find_community_by_invite_code',
    { p_code: normalized }
  );

  if (lookupError) throw lookupError;
  const target = found?.[0];
  if (!target) {
    throw new Error('No community found with that invite code.');
  }

  await supabase
    .from('community_members')
    .delete()
    .eq('community_id', target.id)
    .eq('user_id', params.userId)
    .eq('status', 'REJECTED');

  const { data: memberRow, error: insertError } = await supabase
    .from('community_members')
    .insert({
      community_id: target.id,
      user_id: params.userId,
      role: 'MEMBER',
      status: 'PENDING',
    })
    .select('*')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      throw new Error('You already have a membership request for this flat.');
    }
    throw insertError;
  }

  const community: CommunityRow = {
    id: target.id,
    name: target.name,
    invite_code: target.invite_code,
    monthly_contri_amount: 0,
    created_by: null,
    created_at: memberRow.created_at,
  };

  return {
    ...memberRow,
    community,
  };
}

export async function updateCommunityMonthlyContri(params: {
  communityId: string;
  amount: number;
}): Promise<CommunityRow> {
  if (!Number.isFinite(params.amount) || params.amount < 0) {
    throw new Error('Monthly contri amount must be ₹0 or greater.');
  }

  const [{ data, error }, cycleUpdate] = await Promise.all([
    supabase
      .from('communities')
      .update({ monthly_contri_amount: params.amount })
      .eq('id', params.communityId)
      .select('*')
      .single(),
    supabase
      .from('billing_cycles')
      .update({ base_contri_amount: params.amount })
      .eq('community_id', params.communityId)
      .eq('status', 'ACTIVE'),
  ]);

  if (error) throw error;
  if (cycleUpdate.error) throw cycleUpdate.error;
  return normalizeCommunity(data);
}

export interface RolloverMemberDueInput {
  userId: string;
  previousOwnSpent: number;
}

export async function rolloverBillingCycle(params: {
  communityId: string;
  activeCycle?: BillingCycleRow | null;
  baseContri: number;
  memberDues: RolloverMemberDueInput[];
}): Promise<BillingCycleRow> {
  const now = new Date();
  const cycleMonth = getCurrentCalendarMonthStart(now);
  const cycleLabel = getCurrentCalendarMonthLabel(now);

  if (params.activeCycle && !canRolloverToCurrentMonth(params.activeCycle, now)) {
    throw new Error('Cannot start a future billing month before it begins.');
  }
  if (!Number.isFinite(params.baseContri) || params.baseContri < 0) {
    throw new Error('Base monthly contri must be ₹0 or more.');
  }

  // 1. Close current ACTIVE billing cycle for this community (if any)
  const { data: closedCycles, error: closeError } = await supabase
    .from('billing_cycles')
    .update({
      status: 'CLOSED',
      closed_at: now.toISOString(),
    })
    .eq('community_id', params.communityId)
    .eq('status', 'ACTIVE')
    .select('id');

  if (closeError) {
    console.error('[community] Failed to close active billing cycle:', closeError);
    throw closeError;
  }

  const closedCycleId =
    closedCycles?.[0]?.id ?? params.activeCycle?.id ?? null;

  // 2. Create the new ACTIVE billing cycle locked to the current real-world month
  const { data: newCycle, error: insertCycleError } = await supabase
    .from('billing_cycles')
    .insert({
      community_id: params.communityId,
      label: cycleLabel,
      cycle_month: cycleMonth,
      base_contri_amount: params.baseContri,
      status: 'ACTIVE',
    })
    .select(
      'id, community_id, label, cycle_month, base_contri_amount, status, created_at, closed_at'
    )
    .single();

  if (insertCycleError) {
    console.error(
      '[community] Failed to insert new billing cycle:',
      insertCycleError
    );
    // Attempt to restore previous active cycle if closing succeeded but insert failed
    if (closedCycleId) {
      await supabase
        .from('billing_cycles')
        .update({ status: 'ACTIVE', closed_at: null })
        .eq('id', closedCycleId);
    }
    throw insertCycleError;
  }

  // 3. Update community's monthly_contri_amount
  const { error: commError } = await supabase
    .from('communities')
    .update({ monthly_contri_amount: params.baseContri })
    .eq('id', params.communityId);

  if (commError) {
    console.error(
      '[community] Failed to update community monthly_contri_amount:',
      commError
    );
    throw commError;
  }

  // 4. Insert personalized member_cycle_dues rows for every active member
  if (params.memberDues.length > 0) {
    const dueRows = params.memberDues.map((item) => ({
      cycle_id: newCycle.id,
      community_id: params.communityId,
      user_id: item.userId,
      base_contri: params.baseContri,
      previous_own_spent: item.previousOwnSpent,
      due_amount: Math.max(0, params.baseContri - item.previousOwnSpent),
    }));

    const { error: duesError } = await supabase
      .from('member_cycle_dues')
      .insert(dueRows);

    if (duesError) {
      console.error(
        '[community] Failed to insert member_cycle_dues:',
        duesError
      );
      throw duesError;
    }
  }

  return normalizeBillingCycle(newCycle);
}

export async function dismissCycleDue(dueId: string): Promise<void> {
  const { error } = await supabase
    .from('member_cycle_dues')
    .update({ is_dismissed: true })
    .eq('id', dueId);

  if (error) throw error;
}

export async function cancelMembershipRequest(params: {
  membershipId: string;
  userId: string;
}): Promise<void> {
  const { error } = await supabase
    .from('community_members')
    .delete()
    .eq('id', params.membershipId)
    .eq('user_id', params.userId)
    .in('status', ['PENDING', 'REJECTED']);

  if (error) throw error;
}

export async function reviewJoinRequest(params: {
  membershipId: string;
  decision: 'ACTIVE' | 'REJECTED';
}): Promise<CommunityMemberRow> {
  const { data, error } = await supabase
    .from('community_members')
    .update({ status: params.decision })
    .eq('id', params.membershipId)
    .eq('status', 'PENDING')
    .select('*')
    .single();

  if (error) throw error;
  return data;
}
