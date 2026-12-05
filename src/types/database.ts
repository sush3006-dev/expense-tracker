export type UserRole = 'ADMIN' | 'MEMBER';

export const UserRoleLabel: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MEMBER: 'Member',
};

export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';
export type BillingCycleStatus = 'ACTIVE' | 'CLOSED';

export type TransactionType = 'EXPENSE' | 'CONTRI';
export type PaymentSource = 'CONTRI_POOL' | 'OWN_MONEY';
export type TransactionStatus =
  | 'PENDING'
  | 'REVIEW_WINDOW'
  | 'FROZEN'
  | 'APPROVED'
  | 'REJECTED';

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
};

export type CommunityRow = {
  id: string;
  name: string;
  invite_code: string;
  monthly_contri_amount: number;
  created_by: string | null;
  created_at: string;
};

export type BillingCycleRow = {
  id: string;
  community_id: string;
  label: string;
  cycle_month: string;
  base_contri_amount: number;
  status: BillingCycleStatus;
  created_at: string;
  closed_at: string | null;
};

export type MemberCycleDueRow = {
  id: string;
  cycle_id: string;
  community_id: string;
  user_id: string;
  base_contri: number;
  previous_own_spent: number;
  due_amount: number;
  notified_at: string;
  is_dismissed: boolean;
};

export type CommunityMemberRow = {
  id: string;
  community_id: string;
  user_id: string;
  role: UserRole;
  status: MembershipStatus;
  created_at: string;
};

export type CommunityMembershipWithCommunity = CommunityMemberRow & {
  community: CommunityRow | null;
};

export type CommunityMemberWithProfile = CommunityMemberRow & {
  profile: Pick<ProfileRow, 'id' | 'full_name' | 'email'> | null;
};

export type TransactionRow = {
  id: string;
  community_id: string;
  cycle_id: string;
  user_id: string;
  type: TransactionType;
  payment_source: PaymentSource | null;
  amount: number;
  note: string;
  status: TransactionStatus;
  auto_approve_at: string | null;
  freeze_reason: string | null;
  rejection_reason: string | null;
  receipt_url: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type TransactionAuthorInfo = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
};

export type TransactionWithAuthor = TransactionRow & {
  author: TransactionAuthorInfo | null;
  reviewer: Pick<ProfileRow, 'id' | 'full_name' | 'email'> | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name?: string;
          email?: string;
          created_at?: string;
        };
        Update: {
          full_name?: string;
          email?: string;
        };
        Relationships: [];
      };
      communities: {
        Row: CommunityRow;
        Insert: {
          id?: string;
          name: string;
          invite_code: string;
          monthly_contri_amount?: number;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          name?: string;
          monthly_contri_amount?: number;
        };
        Relationships: [];
      };
      billing_cycles: {
        Row: BillingCycleRow;
        Insert: {
          id?: string;
          community_id: string;
          label: string;
          cycle_month?: string;
          base_contri_amount?: number;
          status?: BillingCycleStatus;
          created_at?: string;
          closed_at?: string | null;
        };
        Update: {
          label?: string;
          cycle_month?: string;
          base_contri_amount?: number;
          status?: BillingCycleStatus;
          closed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'billing_cycles_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          }
        ];
      };
      member_cycle_dues: {
        Row: MemberCycleDueRow;
        Insert: {
          id?: string;
          cycle_id: string;
          community_id: string;
          user_id: string;
          base_contri?: number;
          previous_own_spent?: number;
          due_amount?: number;
          notified_at?: string;
          is_dismissed?: boolean;
        };
        Update: {
          is_dismissed?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'member_cycle_dues_cycle_id_fkey';
            columns: ['cycle_id'];
            isOneToOne: false;
            referencedRelation: 'billing_cycles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'member_cycle_dues_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          }
        ];
      };
      community_members: {
        Row: CommunityMemberRow;
        Insert: {
          id?: string;
          community_id: string;
          user_id: string;
          role?: UserRole;
          status?: MembershipStatus;
          created_at?: string;
        };
        Update: {
          status?: MembershipStatus;
        };
        Relationships: [
          {
            foreignKeyName: 'community_members_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'community_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      transactions: {
        Row: TransactionRow;
        Insert: {
          id?: string;
          community_id: string;
          cycle_id: string;
          user_id: string;
          type: TransactionType;
          payment_source?: PaymentSource | null;
          amount: number;
          note: string;
          status?: TransactionStatus;
          auto_approve_at?: string | null;
          freeze_reason?: string | null;
          rejection_reason?: string | null;
          receipt_url?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          status?: TransactionStatus;
          freeze_reason?: string | null;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'transactions_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'communities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_cycle_id_fkey';
            columns: ['cycle_id'];
            isOneToOne: false;
            referencedRelation: 'billing_cycles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_my_profile_role: {
        Args: Record<string, never>;
        Returns: string;
      };
      is_active_community_member: {
        Args: { p_community_id: string };
        Returns: boolean;
      };
      is_community_admin: {
        Args: { p_community_id: string };
        Returns: boolean;
      };
      get_my_community_role: {
        Args: { p_community_id: string };
        Returns: string;
      };
      get_member_community_role: {
        Args: { p_community_id: string; p_user_id: string };
        Returns: string;
      };
      find_community_by_invite_code: {
        Args: { p_code: string };
        Returns: {
          id: string;
          name: string;
          invite_code: string;
        }[];
      };
      rollover_billing_cycle: {
        Args: {
          p_community_id: string;
          p_next_label: string;
          p_base_contri: number;
        };
        Returns: BillingCycleRow;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
