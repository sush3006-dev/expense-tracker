# FlatPool

![Expo](https://img.shields.io/badge/Expo-React_Native-000020?style=flat-square&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_&_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

A mobile-first shared flat expense and contribution tracker built with React Native (Expo) and Supabase. Designed for transparent group accounting with receipt verification and database-enforced 4-eyes approval workflows.

---

## Features

- **Unified Ledger:** Real-time overview of Total Contri Pool, Total Spent, Pool Left, and Per-Person Share calculated strictly from `APPROVED` transactions.
- **4-Eyes Approval Workflow:** Enforced via PostgreSQL Row Level Security (RLS)—no user can approve their own entries. Rejections require a reason; pending entries can be canceled before review.
- **Receipt Capture:** Attach bill photos via camera or gallery (`expo-image-picker`), stored in Supabase Storage with full-screen preview.
- **Member Settlements:** Automated per-flatmate breakdown (`Gets back`, `Owes`, or `Settled`) with monthly/all-time filtering and 1-tap WhatsApp summary export.
- **Zero-Friction Auth:** Google OAuth & Email/Password sign-in with automatic `MEMBER` profile provisioning via PostgreSQL triggers.

---

## Role-Based Access

| Role | Navigation | Approval Scope |
| :--- | :--- | :--- |
| **Member** | `Home` · `Members` · `+` · `Profile` | Read-only status on own requests |
| **Admin** | `Home` · `Members` · `+` · `Approvals` · `Profile` | Reviews **Member** & **Super Admin** entries |
| **Super Admin** | `Home` · `Members` · `+` · `Approvals` · `Profile` | Reviews **Admin** entries only |

---

## Tech Stack

- **Frontend:** React Native, Expo, TypeScript
- **Backend:** Supabase (PostgreSQL, Row Level Security, Auth, Storage)
- **Media:** `expo-image-picker`

---

## Getting Started

### 1. Install Dependencies
```bash
git clone [https://github.com/sush3006-dev4/flatpool.git](https://github.com/sush3006-dev4/flatpool.git)
cd flatpool
npm install