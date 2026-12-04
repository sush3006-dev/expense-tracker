package com.example.viewmodel

import androidx.lifecycle.ViewModel
import com.example.data.AppTab
import com.example.data.ApprovalCategory
import com.example.data.ApprovalItem
import com.example.data.ApprovalPerspective
import com.example.data.ApprovalStatus
import com.example.data.CommonPoolSummary
import com.example.data.FlatCommunityInfo
import com.example.data.FlatPoolHandlers
import com.example.data.Flatmate
import com.example.data.LedgerEntry
import com.example.data.LedgerType
import com.example.data.MemberMonthlySummary
import com.example.data.MemberRole
import com.example.data.MockData
import com.example.data.OnboardingStep
import com.example.data.PaymentSource
import com.example.data.QuickAddDraft
import com.example.data.QuickAddTab
import com.example.data.RoleMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class FlatPoolUiState(
    val isInOnboarding: Boolean = true,
    val onboardingStep: OnboardingStep = OnboardingStep.WELCOME,
    val pendingJoinCode: String = "482916",
    val pendingJoinFlatName: String = "Flat 402 · Cedar Loft",
    val activeTab: AppTab = AppTab.HOME,
    val community: FlatCommunityInfo = MockData.defaultCommunity,
    val flatmates: List<Flatmate> = MockData.flatmates,
    val currentUserId: String = MockData.CURRENT_USER_ID,
    val roleMode: RoleMode = RoleMode.ADMIN,
    val approvalPerspective: ApprovalPerspective = ApprovalPerspective.ADMIN,
    val show27thBanner: Boolean = true,
    val ledgerEntries: List<LedgerEntry> = MockData.initialLedgerEntries,
    val approvals: List<ApprovalItem> = MockData.initialApprovals,
    val expandedMemberId: String? = MockData.flatmates.firstOrNull()?.id,
    val isQuickAddOpen: Boolean = false,
    val quickAddDraft: QuickAddDraft = QuickAddDraft(),
    val snackbarMessage: String? = null
) {
    val currentUser: Flatmate
        get() = flatmates.firstOrNull { it.id == currentUserId } ?: flatmates.first()

    val currentMonthLedger: List<LedgerEntry>
        get() = ledgerEntries.filter { it.monthKey == community.activeMonth }

    val poolSummary: CommonPoolSummary
        get() {
            val original = flatmates.sumOf { it.originalContri }
            val monthEntries = currentMonthLedger
            val contriSpent = monthEntries
                .filter { it.type == LedgerType.CONTRI }
                .sumOf { it.amount }
            val ownSpent = monthEntries
                .filter { it.type == LedgerType.OWN }
                .sumOf { it.amount }
            return CommonPoolSummary(
                originalCommonContri = original,
                totalContriSpent = contriSpent,
                totalOwnSpent = ownSpent,
                remainingPoolBalance = (original - contriSpent).coerceAtLeast(0)
            )
        }

    val memberSummaries: List<MemberMonthlySummary>
        get() {
            val monthEntries = currentMonthLedger
            return flatmates.map { member ->
                val contriExp = monthEntries
                    .filter { it.memberId == member.id && it.type == LedgerType.CONTRI }
                    .sumOf { it.amount }
                val ownExp = monthEntries
                    .filter { it.memberId == member.id && it.type == LedgerType.OWN }
                    .sumOf { it.amount }
                val total = contriExp + ownExp
                // Share of pool spend is divided across 6 flatmates or member's personal contri balance
                val remaining = member.originalContri - contriExp
                MemberMonthlySummary(
                    flatmate = member,
                    originalContri = member.originalContri,
                    contriExpense = contriExp,
                    ownExpense = ownExp,
                    totalExpense = total,
                    remainingBalance = remaining
                )
            }
        }

    val pendingApprovalsCountForBadge: Int
        get() = filteredApprovals(approvalPerspective, ApprovalStatus.PENDING).size

    fun filteredApprovals(
        perspective: ApprovalPerspective,
        status: ApprovalStatus
    ): List<ApprovalItem> {
        return approvals.filter { item ->
            item.status == status && when (perspective) {
                ApprovalPerspective.ADMIN -> !item.isAdminSubmission
                ApprovalPerspective.SUB_ADMIN -> item.isAdminSubmission
                ApprovalPerspective.MEMBER -> item.submittedById == currentUserId
            }
        }
    }
}

class FlatPoolViewModel : ViewModel(), FlatPoolHandlers {

    private val _uiState = MutableStateFlow(FlatPoolUiState())
    val uiState: StateFlow<FlatPoolUiState> = _uiState.asStateFlow()

    private var nextIdCounter = 100

    fun setOnboardingStep(step: OnboardingStep) {
        _uiState.update { it.copy(onboardingStep = step) }
    }

    fun enterDemoDashboard() {
        _uiState.update {
            it.copy(
                isInOnboarding = false,
                activeTab = AppTab.HOME,
                snackbarMessage = "Welcome to ${it.community.name}"
            )
        }
    }

    fun openOnboardingPreview() {
        _uiState.update {
            it.copy(
                isInOnboarding = true,
                onboardingStep = OnboardingStep.WELCOME
            )
        }
    }

    fun selectTab(tab: AppTab) {
        _uiState.update { it.copy(activeTab = tab) }
    }

    fun selectMonth(monthKey: String) {
        _uiState.update {
            it.copy(community = it.community.copy(activeMonth = monthKey))
        }
    }

    fun dismiss27thBanner() {
        _uiState.update { it.copy(show27thBanner = false) }
    }

    fun toggleMemberExpanded(memberId: String) {
        _uiState.update { state ->
            state.copy(
                expandedMemberId = if (state.expandedMemberId == memberId) null else memberId
            )
        }
    }

    fun openQuickAdd(
        initialTab: QuickAddTab = QuickAddTab.ADD_EXPENSE,
        prefillAmount: String = "",
        prefillNote: String = "",
        prefillSource: PaymentSource = PaymentSource.CONTRI,
        editingApprovalId: String? = null
    ) {
        _uiState.update {
            it.copy(
                isQuickAddOpen = true,
                quickAddDraft = QuickAddDraft(
                    editingApprovalId = editingApprovalId,
                    initialTab = initialTab,
                    initialAmount = prefillAmount,
                    initialNote = prefillNote,
                    initialSource = prefillSource
                )
            )
        }
    }

    fun closeQuickAdd() {
        _uiState.update { it.copy(isQuickAddOpen = false) }
    }

    fun setRoleMode(mode: RoleMode) {
        _uiState.update {
            val mappedPerspective = when (mode) {
                RoleMode.ADMIN -> ApprovalPerspective.ADMIN
                RoleMode.MEMBER -> ApprovalPerspective.MEMBER
            }
            it.copy(
                roleMode = mode,
                approvalPerspective = mappedPerspective,
                snackbarMessage = "Switched to ${mode.label}"
            )
        }
    }

    fun setApprovalPerspective(perspective: ApprovalPerspective) {
        _uiState.update { state ->
            val syncedMode = when (perspective) {
                ApprovalPerspective.ADMIN -> RoleMode.ADMIN
                ApprovalPerspective.MEMBER -> RoleMode.MEMBER
                ApprovalPerspective.SUB_ADMIN -> state.roleMode
            }
            state.copy(
                approvalPerspective = perspective,
                roleMode = syncedMode
            )
        }
    }

    fun showMessage(message: String) {
        _uiState.update { it.copy(snackbarMessage = message) }
    }

    fun clearMessage() {
        _uiState.update { it.copy(snackbarMessage = null) }
    }

    // --- Backend-Ready Placeholder Handlers ---

    override fun onCreateCommunity(flatName: String, monthlyTarget: Int, userName: String) {
        val cleanFlat = flatName.trim().ifEmpty { "Flat 402 · Cedar Loft" }
        val cleanName = userName.trim().ifEmpty { _uiState.value.currentUser.name }
        val cleanTarget = monthlyTarget.coerceAtLeast(500)
        _uiState.update { state ->
            val updatedMembers = state.flatmates.map { member ->
                val updated = if (member.id == state.currentUserId) {
                    member.copy(name = cleanName, initials = toInitials(cleanName))
                } else {
                    member
                }
                updated.copy(originalContri = cleanTarget)
            }
            state.copy(
                isInOnboarding = false,
                activeTab = AppTab.HOME,
                roleMode = RoleMode.ADMIN,
                approvalPerspective = ApprovalPerspective.ADMIN,
                flatmates = updatedMembers,
                community = state.community.copy(
                    name = cleanFlat,
                    monthlyContriPerMember = cleanTarget
                ),
                snackbarMessage = "Community created · Invite code ${state.community.inviteCode}"
            )
        }
    }

    override fun onJoinCommunity(inviteCode: String, userName: String) {
        val cleanCode = inviteCode.filter { it.isDigit() }.take(6).ifEmpty { "482916" }
        _uiState.update {
            it.copy(
                pendingJoinCode = cleanCode,
                onboardingStep = OnboardingStep.WAITING_APPROVAL
            )
        }
    }

    override fun onSubmitExpense(
        amount: Int,
        note: String,
        source: PaymentSource,
        attachmentUri: String?,
        editingApprovalId: String?
    ) {
        val state = _uiState.value
        val user = state.currentUser
        val isAdminSubmitting = user.role == MemberRole.ADMIN
        val newItem = ApprovalItem(
            id = editingApprovalId ?: "a_${nextIdCounter++}",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.PENDING,
            submittedById = user.id,
            submittedByName = user.name,
            submittedByRole = user.role,
            isAdminSubmission = isAdminSubmitting,
            title = note.trim().ifEmpty { "Shared Flat Expense" },
            subtitle = if (isAdminSubmitting) {
                "Submitted via ${source.label} · Sub-Admin verification"
            } else {
                "Submitted via ${source.label}"
            },
            amount = amount,
            paymentSource = source,
            timestampLabel = "Just now",
            hasAttachment = attachmentUri != null,
            attachmentLabel = if (attachmentUri != null) "Bill_Photo_Attached.jpg" else null,
            rejectionReason = null
        )

        _uiState.update { current ->
            val updatedQueue = if (editingApprovalId != null) {
                current.approvals.map { if (it.id == editingApprovalId) newItem else it }
            } else {
                listOf(newItem) + current.approvals
            }
            current.copy(
                approvals = updatedQueue,
                isQuickAddOpen = false,
                snackbarMessage = if (editingApprovalId != null) {
                    "Updated & resubmitted for approval"
                } else {
                    "Expense submitted for approval"
                }
            )
        }
    }

    override fun onPayContri(
        amount: Int,
        attachmentUri: String?,
        editingApprovalId: String?
    ) {
        val state = _uiState.value
        val user = state.currentUser
        val isAdminSubmitting = user.role == MemberRole.ADMIN
        val newItem = ApprovalItem(
            id = editingApprovalId ?: "a_${nextIdCounter++}",
            category = ApprovalCategory.CONTRI_RENEWAL,
            status = ApprovalStatus.PENDING,
            submittedById = user.id,
            submittedByName = user.name,
            submittedByRole = user.role,
            isAdminSubmission = isAdminSubmitting,
            title = "Monthly Contri Refill",
            subtitle = if (isAdminSubmitting) {
                "Admin contri transfer · awaiting Sub-Admin check"
            } else {
                "UPI contribution sent · awaiting Admin check"
            },
            amount = amount,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "Just now",
            hasAttachment = attachmentUri != null,
            attachmentLabel = if (attachmentUri != null) "UPI_Screenshot.jpg" else null,
            rejectionReason = null
        )

        _uiState.update { current ->
            val updatedQueue = if (editingApprovalId != null) {
                current.approvals.map { if (it.id == editingApprovalId) newItem else it }
            } else {
                listOf(newItem) + current.approvals
            }
            current.copy(
                approvals = updatedQueue,
                isQuickAddOpen = false,
                snackbarMessage = "Admin notified of ₹$amount contri payment"
            )
        }
    }

    override fun onApprove(approvalId: String) {
        _uiState.update { state ->
            val target = state.approvals.firstOrNull { it.id == approvalId } ?: return@update state
            val updatedApprovals = state.approvals.map {
                if (it.id == approvalId) it.copy(status = ApprovalStatus.APPROVED, rejectionReason = null)
                else it
            }
            val addedLedger = when (target.category) {
                ApprovalCategory.EXPENSE -> {
                    val ledgerType = if (target.paymentSource == PaymentSource.OWN) {
                        LedgerType.OWN
                    } else {
                        LedgerType.CONTRI
                    }
                    LedgerEntry(
                        id = "l_${nextIdCounter++}",
                        monthKey = state.community.activeMonth,
                        dateLabel = "27 ${state.community.activeMonth}",
                        memberId = target.submittedById,
                        memberName = target.submittedByName,
                        note = target.title,
                        amount = target.amount ?: 0,
                        type = ledgerType
                    )
                }
                ApprovalCategory.CONTRI_RENEWAL -> {
                    LedgerEntry(
                        id = "l_${nextIdCounter++}",
                        monthKey = state.community.activeMonth,
                        dateLabel = "27 ${state.community.activeMonth}",
                        memberId = target.submittedById,
                        memberName = target.submittedByName,
                        note = "Monthly Contri Refill · Approved",
                        amount = target.amount ?: state.community.monthlyContriPerMember,
                        type = LedgerType.REFILL
                    )
                }
                ApprovalCategory.JOIN_REQUEST -> null
            }

            state.copy(
                approvals = updatedApprovals,
                ledgerEntries = if (addedLedger != null) listOf(addedLedger) + state.ledgerEntries else state.ledgerEntries,
                snackbarMessage = "Approved: ${target.title}"
            )
        }
    }

    override fun onReject(approvalId: String, reason: String) {
        val cleanReason = reason.trim().ifEmpty { "Please verify amount or attach receipt." }
        _uiState.update { state ->
            val target = state.approvals.firstOrNull { it.id == approvalId } ?: return@update state
            val updatedApprovals = state.approvals.map {
                if (it.id == approvalId) {
                    it.copy(status = ApprovalStatus.REJECTED, rejectionReason = cleanReason)
                } else {
                    it
                }
            }
            state.copy(
                approvals = updatedApprovals,
                snackbarMessage = "Rejected: ${target.title}"
            )
        }
    }

    override fun onResubmit(approvalItem: ApprovalItem) {
        val tab = if (approvalItem.category == ApprovalCategory.CONTRI_RENEWAL) {
            QuickAddTab.PAY_CONTRI
        } else {
            QuickAddTab.ADD_EXPENSE
        }
        openQuickAdd(
            initialTab = tab,
            prefillAmount = approvalItem.amount?.toString().orEmpty(),
            prefillNote = approvalItem.title,
            prefillSource = approvalItem.paymentSource ?: PaymentSource.CONTRI,
            editingApprovalId = approvalItem.id
        )
    }

    private fun toInitials(name: String): String {
        val parts = name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
        return when {
            parts.size >= 2 -> "${parts[0].first()}${parts[1].first()}".uppercase()
            parts.size == 1 -> parts[0].take(2).uppercase()
            else -> "FP"
        }
    }
}
