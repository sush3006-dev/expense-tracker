package com.example.data

/**
 * Clean placeholder handler contracts so a real backend (REST / Firebase / Supabase)
 * can be wired in later without touching screen composables.
 */
interface FlatPoolHandlers {
    fun onCreateCommunity(flatName: String, monthlyTarget: Int, userName: String)
    fun onJoinCommunity(inviteCode: String, userName: String)
    fun onSubmitExpense(
        amount: Int,
        note: String,
        source: PaymentSource,
        attachmentUri: String?,
        editingApprovalId: String? = null
    )
    fun onPayContri(
        amount: Int,
        attachmentUri: String?,
        editingApprovalId: String? = null
    )
    fun onApprove(approvalId: String)
    fun onReject(approvalId: String, reason: String)
    fun onResubmit(approvalItem: ApprovalItem)
}
