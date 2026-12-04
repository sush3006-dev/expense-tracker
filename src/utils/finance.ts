import type { ProfileRow, TransactionWithAuthor } from '../types/database';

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
  profile: ProfileRow;
  contriPaid: number;
  ownSpent: number;
  netAmount: number;
  statusKind: 'GETS_BACK' | 'OWES' | 'SETTLED';
  roundedAbsNet: number;
}

export function computeFlatFinancialSummary(
  transactions: TransactionWithAuthor[],
  memberCount: number
): FlatFinancialSummary {
  let totalContriPool = 0;
  let poolSpent = 0;
  let ownMoneySpent = 0;

  for (const tx of transactions) {
    if (tx.status !== 'APPROVED') continue;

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
  profiles: ProfileRow[]
): MemberBalanceSummary[] {
  const summary = computeFlatFinancialSummary(transactions, profiles.length);

  const contriByUser = new Map<string, number>();
  const ownByUser = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.status !== 'APPROVED') continue;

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

  return profiles.map((profile) => {
    const contriPaid = contriByUser.get(profile.id) ?? 0;
    const ownSpent = ownByUser.get(profile.id) ?? 0;
    const netAmount = contriPaid + ownSpent - summary.perPersonShare;
    const roundedNet = Math.round(netAmount);

    let statusKind: MemberBalanceSummary['statusKind'] = 'SETTLED';
    if (roundedNet > 0) statusKind = 'GETS_BACK';
    else if (roundedNet < 0) statusKind = 'OWES';

    return {
      profile,
      contriPaid,
      ownSpent,
      netAmount,
      statusKind,
      roundedAbsNet: Math.abs(roundedNet),
    };
  });
}

