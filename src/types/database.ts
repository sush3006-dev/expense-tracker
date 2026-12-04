export type UserRole = 'MEMBER' | 'ADMIN' | 'SUPER_ADMIN';

export const UserRoleLabel: Record<UserRole, string> = {
  MEMBER: 'Member',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
};

export type TransactionType = 'EXPENSE' | 'CONTRI';
export type PaymentSource = 'CONTRI_POOL' | 'OWN_MONEY';
export type TransactionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
};

export type TransactionRow = {
  id: string;
  user_id: string;
  type: TransactionType;
  payment_source: PaymentSource | null;
  amount: number;
  note: string;
  status: TransactionStatus;
  rejection_reason: string | null;
  receipt_url: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type TransactionWithAuthor = TransactionRow & {
  author: Pick<ProfileRow, 'id' | 'full_name' | 'email' | 'role'> | null;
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
          role?: UserRole;
          created_at?: string;
        };
        Update: {
          full_name?: string;
          email?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: TransactionRow;
        Insert: {
          id?: string;
          user_id: string;
          type: TransactionType;
          payment_source?: PaymentSource | null;
          amount: number;
          note: string;
          status?: TransactionStatus;
          rejection_reason?: string | null;
          receipt_url?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          status?: TransactionStatus;
          rejection_reason?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_my_profile_role: {
        Args: Record<string, never>;
        Returns: string;
      };
      get_profile_role_by_id: {
        Args: { p_user_id: string };
        Returns: string;
      };
      can_review_transaction: {
        Args: { p_submitter_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
