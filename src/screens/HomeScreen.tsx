import React from 'react';
import type { TransactionWithAuthor, UserRole } from '../types/database';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { MemberDashboard } from './dashboards/MemberDashboard';
import { SuperAdminDashboard } from './dashboards/SuperAdminDashboard';

interface HomeScreenProps {
  role: UserRole;
  currentUserId: string;
  memberCount: number;
  transactions: TransactionWithAuthor[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onApprove: (txId: string) => Promise<void>;
  onReject: (txId: string, reason: string) => Promise<void>;
}

export function HomeScreen({
  role,
  currentUserId,
  memberCount,
  transactions,
  loading,
  error,
  onRefresh,
  onApprove,
  onReject,
}: HomeScreenProps) {
  if (role === 'ADMIN') {
    return (
      <AdminDashboard
        currentUserId={currentUserId}
        memberCount={memberCount}
        transactions={transactions}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onApprove={onApprove}
        onReject={onReject}
      />
    );
  }

  if (role === 'SUPER_ADMIN') {
    return (
      <SuperAdminDashboard
        currentUserId={currentUserId}
        memberCount={memberCount}
        transactions={transactions}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onApprove={onApprove}
        onReject={onReject}
      />
    );
  }

  return (
    <MemberDashboard
      currentUserId={currentUserId}
      memberCount={memberCount}
      transactions={transactions}
      loading={loading}
      error={error}
      onRefresh={onRefresh}
    />
  );
}
