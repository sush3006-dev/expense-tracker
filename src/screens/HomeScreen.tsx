import React from 'react';
import type {
  BillingCycleRow,
  CommunityMemberWithProfile,
  MemberCycleDueRow,
  TransactionWithAuthor,
  UserRole,
} from '../types/database';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { MemberDashboard } from './dashboards/MemberDashboard';

interface HomeScreenProps {
  communityName: string;
  monthlyContriAmount: number;
  role: UserRole;
  currentUserId: string;
  members: CommunityMemberWithProfile[];
  transactions: TransactionWithAuthor[];
  cycles: BillingCycleRow[];
  selectedCycle: BillingCycleRow | null;
  isArchivedCycle: boolean;
  activeDue: MemberCycleDueRow | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSelectCycle: (cycleId: string) => void;
  onOpenApprovals: () => void;
  onViewAllHistory: () => void;
  onUpdateMonthlyContri: (amount: number) => Promise<void>;
  onPayDueContri: (amount: number) => void;
  onDismissDue: (dueId: string) => Promise<void>;
  onCancel: (txId: string) => Promise<void>;
}

export function HomeScreen({
  communityName,
  monthlyContriAmount,
  role,
  currentUserId,
  members,
  transactions,
  cycles,
  selectedCycle,
  isArchivedCycle,
  activeDue,
  loading,
  error,
  onRefresh,
  onSelectCycle,
  onOpenApprovals,
  onViewAllHistory,
  onUpdateMonthlyContri,
  onPayDueContri,
  onDismissDue,
  onCancel,
}: HomeScreenProps) {
  if (role === 'ADMIN') {
    return (
      <AdminDashboard
        communityName={communityName}
        monthlyContriAmount={monthlyContriAmount}
        currentUserId={currentUserId}
        members={members}
        transactions={transactions}
        cycles={cycles}
        selectedCycle={selectedCycle}
        isArchivedCycle={isArchivedCycle}
        activeDue={activeDue}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onSelectCycle={onSelectCycle}
        onOpenApprovals={onOpenApprovals}
        onViewAllHistory={onViewAllHistory}
        onUpdateMonthlyContri={onUpdateMonthlyContri}
        onPayDueContri={onPayDueContri}
        onDismissDue={onDismissDue}
        onCancel={onCancel}
      />
    );
  }

  return (
    <MemberDashboard
      communityName={communityName}
      monthlyContriAmount={monthlyContriAmount}
      currentUserId={currentUserId}
      members={members}
      transactions={transactions}
      cycles={cycles}
      selectedCycle={selectedCycle}
      isArchivedCycle={isArchivedCycle}
      activeDue={activeDue}
      loading={loading}
      error={error}
      onRefresh={onRefresh}
      onSelectCycle={onSelectCycle}
      onOpenApprovals={onOpenApprovals}
      onViewAllHistory={onViewAllHistory}
      onPayDueContri={onPayDueContri}
      onDismissDue={onDismissDue}
      onCancel={onCancel}
    />
  );
}
