import type {
  CommunityMemberWithProfile,
  TransactionWithAuthor,
} from '../types/database';

export interface FlatFinancialSummary {
  totalContriPool: number;
  poolSpent: number;
  ownMoneySpent: number;
  totalSpent: number;
  netBalance: number;
  perPersonShare: number;
  memberCount: number;
}

export interface MemberBalanceSummary {
  member: CommunityMemberWithProfile;
  contriPaid: number;
  ownSpent: number;
  netAmount: number;
  statusKind: 'GETS_BACK' | 'OWES' | 'SETTLED';
  roundedAbsNet: number;
}

export function isAutoApprovedAfter24h(
  tx: Pick<TransactionWithAuthor, 'status' | 'auto_approve_at'>,
  nowMs: number = Date.now()
): boolean {
  if (tx.status !== 'REVIEW_WINDOW' || !tx.auto_approve_at) return false;
  const target = new Date(tx.auto_approve_at).getTime();
  return !Number.isNaN(target) && nowMs >= target;
}

export function isInActiveReviewWindow(
  tx: Pick<TransactionWithAuthor, 'status' | 'auto_approve_at'>,
  nowMs: number = Date.now()
): boolean {
  if (tx.status !== 'REVIEW_WINDOW' || !tx.auto_approve_at) return false;
  const target = new Date(tx.auto_approve_at).getTime();
  return !Number.isNaN(target) && nowMs < target;
}

export function isEffectivelyApproved(
  tx: Pick<TransactionWithAuthor, 'status' | 'auto_approve_at'>,
  nowMs: number = Date.now()
): boolean {
  return tx.status === 'APPROVED' || isAutoApprovedAfter24h(tx, nowMs);
}

export function formatRemainingReviewTime(
  autoApproveAt: string | null,
  nowMs: number = Date.now()
): string {
  if (!autoApproveAt) return 'Review window active';
  const diffMs = new Date(autoApproveAt).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Auto-approved';

  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) {
    return `Auto-approves in ${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0 || hours >= 12) {
    return `Auto-approves in ${hours}h`;
  }
  return `Auto-approves in ${hours}h ${minutes}m`;
}

export function computeFlatFinancialSummary(
  transactions: TransactionWithAuthor[],
  memberCount: number,
  nowMs: number = Date.now()
): FlatFinancialSummary {
  let totalContriPool = 0;
  let poolSpent = 0;
  let ownMoneySpent = 0;

  for (const tx of transactions) {
    if (!isEffectivelyApproved(tx, nowMs)) continue;

    if (tx.type === 'CONTRI') {
      totalContriPool += tx.amount;
    } else if (tx.type === 'EXPENSE') {
      if (tx.payment_source === 'CONTRI_POOL') {
        poolSpent += tx.amount;
      } else if (tx.payment_source === 'OWN_MONEY') {
        ownMoneySpent += tx.amount;
      }
    }
  }

  const totalSpent = poolSpent + ownMoneySpent;
  const netBalance = totalContriPool - poolSpent;
  const perPersonShare = memberCount > 0 ? totalSpent / memberCount : 0;

  return {
    totalContriPool,
    poolSpent,
    ownMoneySpent,
    totalSpent,
    netBalance,
    perPersonShare,
    memberCount,
  };
}

export function computeMemberBalances(
  transactions: TransactionWithAuthor[],
  activeMembers: CommunityMemberWithProfile[],
  nowMs: number = Date.now()
): MemberBalanceSummary[] {
  const summary = computeFlatFinancialSummary(
    transactions,
    activeMembers.length,
    nowMs
  );

  const contriByUser = new Map<string, number>();
  const ownByUser = new Map<string, number>();

  for (const tx of transactions) {
    if (!isEffectivelyApproved(tx, nowMs)) continue;

    if (tx.type === 'CONTRI') {
      contriByUser.set(
        tx.user_id,
        (contriByUser.get(tx.user_id) ?? 0) + tx.amount
      );
    } else if (
      tx.type === 'EXPENSE' &&
      tx.payment_source === 'OWN_MONEY'
    ) {
      ownByUser.set(
        tx.user_id,
        (ownByUser.get(tx.user_id) ?? 0) + tx.amount
      );
    }
  }

  return activeMembers.map((member) => {
    const contriPaid = contriByUser.get(member.user_id) ?? 0;
    const ownSpent = ownByUser.get(member.user_id) ?? 0;
    const netAmount = contriPaid + ownSpent - summary.perPersonShare;
    const roundedNet = Math.round(netAmount);

    let statusKind: MemberBalanceSummary['statusKind'] = 'SETTLED';
    if (roundedNet > 0) statusKind = 'GETS_BACK';
    else if (roundedNet < 0) statusKind = 'OWES';

    return {
      member,
      contriPaid,
      ownSpent,
      netAmount,
      statusKind,
      roundedAbsNet: Math.abs(roundedNet),
    };
  });
}
