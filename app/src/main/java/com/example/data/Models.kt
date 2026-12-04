package com.example.data

enum class MemberRole(val label: String) {
    ADMIN("Admin"),
    SUB_ADMIN("Sub-Admin"),
    MEMBER("Member")
}

enum class RoleMode(val label: String) {
    MEMBER("Member Mode"),
    ADMIN("Admin Mode")
}

enum class ApprovalPerspective(val label: String) {
    ADMIN("Admin"),
    SUB_ADMIN("Sub-Admin"),
    MEMBER("Member")
}

enum class PaymentSource(val label: String, val badgeText: String) {
    CONTRI("Contri Money", "Contri"),
    OWN("Own Money", "Own")
}

enum class LedgerType(val badgeText: String) {
    CONTRI("Contri"),
    OWN("Own"),
    REFILL("Refill")
}

enum class ApprovalCategory(val label: String) {
    JOIN_REQUEST("Join Request"),
    CONTRI_RENEWAL("Contri Renewal"),
    EXPENSE("Expense")
}

enum class ApprovalStatus {
    PENDING,
    REJECTED,
    APPROVED
}

enum class QuickAddTab {
    ADD_EXPENSE,
    PAY_CONTRI
}

enum class AppTab {
    HOME,
    MEMBERS,
    APPROVALS,
    PROFILE
}

enum class OnboardingStep {
    WELCOME,
    AUTH_AND_COMMUNITY,
    WAITING_APPROVAL
}

data class Flatmate(
    val id: String,
    val name: String,
    val initials: String,
    val room: String,
    val email: String,
    val role: MemberRole,
    val originalContri: Int,
    val avatarColorIndex: Int
)

data class LedgerEntry(
    val id: String,
    val monthKey: String, // e.g., "Oct", "Nov", "Dec"
    val dateLabel: String, // e.g., "27 Dec"
    val memberId: String,
    val memberName: String,
    val note: String,
    val amount: Int,
    val type: LedgerType
)

data class ApprovalItem(
    val id: String,
    val category: ApprovalCategory,
    val status: ApprovalStatus,
    val submittedById: String,
    val submittedByName: String,
    val submittedByRole: MemberRole,
    val isAdminSubmission: Boolean,
    val title: String,
    val subtitle: String,
    val amount: Int?,
    val paymentSource: PaymentSource?,
    val timestampLabel: String,
    val hasAttachment: Boolean,
    val attachmentLabel: String?,
    val rejectionReason: String? = null
)

data class MemberMonthlySummary(
    val flatmate: Flatmate,
    val originalContri: Int,
    val contriExpense: Int,
    val ownExpense: Int,
    val totalExpense: Int,
    val remainingBalance: Int
)

data class CommonPoolSummary(
    val originalCommonContri: Int,
    val totalContriSpent: Int,
    val totalOwnSpent: Int,
    val remainingPoolBalance: Int
)

data class FlatCommunityInfo(
    val name: String,
    val inviteCode: String,
    val monthlyContriPerMember: Int,
    val activeMonth: String,
    val availableMonths: List<String> = listOf("Oct", "Nov", "Dec")
)

data class QuickAddDraft(
    val editingApprovalId: String? = null,
    val initialTab: QuickAddTab = QuickAddTab.ADD_EXPENSE,
    val initialAmount: String = "",
    val initialNote: String = "",
    val initialSource: PaymentSource = PaymentSource.CONTRI
)
