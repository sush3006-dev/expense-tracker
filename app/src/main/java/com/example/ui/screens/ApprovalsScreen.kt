package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.ApprovalCategory
import com.example.data.ApprovalItem
import com.example.data.ApprovalPerspective
import com.example.data.ApprovalStatus
import com.example.ui.components.EditorialButtonStyle
import com.example.ui.components.EditorialPillButton
import com.example.ui.components.EditorialPillToggle
import com.example.ui.components.EditorialTextField
import com.example.ui.components.PaperCard
import com.example.ui.components.StatusPillBadge
import com.example.ui.components.formatRupees
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.RustAccent
import com.example.ui.theme.RustSoft
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmTerracotta

private enum class ApprovalFilterTab(val label: String, val status: ApprovalStatus) {
    PENDING("Pending", ApprovalStatus.PENDING),
    REJECTED("Rejected", ApprovalStatus.REJECTED)
}

@Composable
fun ApprovalsScreen(
    perspective: ApprovalPerspective,
    pendingItems: List<ApprovalItem>,
    rejectedItems: List<ApprovalItem>,
    onPerspectiveChange: (ApprovalPerspective) -> Unit,
    onApprove: (String) -> Unit,
    onReject: (String, String) -> Unit,
    onResubmit: (ApprovalItem) -> Unit,
    modifier: Modifier = Modifier
) {
    var selectedFilter by rememberSaveable { mutableStateOf(ApprovalFilterTab.PENDING) }
    val activeList = if (selectedFilter == ApprovalFilterTab.PENDING) pendingItems else rejectedItems

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = FlatPoolTokens.SpaceXl,
            vertical = FlatPoolTokens.SpaceLg
        ),
        verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)
    ) {
        item(key = "approvals_header") {
            Column(verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.approvals_title),
                        style = MaterialTheme.typography.headlineSmall,
                        color = DeepEspresso
                    )
                    StatusPillBadge(
                        text = "${pendingItems.size} pending",
                        containerColor = if (pendingItems.isEmpty()) OliveSoft else TerracottaSoft
                    )
                }

                // Maker-Checker View Switcher: Admin | Sub-Admin | Member
                EditorialPillToggle(
                    options = ApprovalPerspective.entries,
                    selectedOption = perspective,
                    labelProvider = { it.label },
                    onSelect = onPerspectiveChange,
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = SoftSand,
                    selectedFillColor = LightPeachCream,
                    testTagPrefix = "approvals_role"
                )

                val viewNote = when (perspective) {
                    ApprovalPerspective.ADMIN -> "Review join requests, contri renewals, and member expenses."
                    ApprovalPerspective.SUB_ADMIN -> "Verify the Admin's own submitted contri & expenses (maker-checker)."
                    ApprovalPerspective.MEMBER -> "Track your own pending entries or edit & resubmit rejected ones."
                }
                Text(
                    text = viewNote,
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )

                // Pending | Rejected Pill Filter
                EditorialPillToggle(
                    options = ApprovalFilterTab.entries,
                    selectedOption = selectedFilter,
                    labelProvider = { tab ->
                        val count = if (tab == ApprovalFilterTab.PENDING) pendingItems.size else rejectedItems.size
                        "${tab.label} ($count)"
                    },
                    onSelect = { selectedFilter = it },
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = SoftSand,
                    selectedFillColor = WarmTerracotta,
                    selectedTextColor = LightPeachCream,
                    testTagPrefix = "approvals_filter"
                )
            }
        }

        if (activeList.isEmpty()) {
            item(key = "approvals_empty") {
                PaperCard(
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = LightPeachCream
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.TaskAlt,
                            contentDescription = null,
                            tint = EspressoMuted,
                            modifier = Modifier.size(34.dp)
                        )
                        Text(
                            text = if (selectedFilter == ApprovalFilterTab.PENDING) {
                                stringResource(R.string.approvals_empty_pending)
                            } else {
                                stringResource(R.string.approvals_empty_rejected)
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = EspressoMuted
                        )
                    }
                }
            }
        } else {
            items(activeList, key = { it.id }) { item ->
                ApprovalQueueCard(
                    item = item,
                    perspective = perspective,
                    onApprove = { onApprove(item.id) },
                    onReject = { reason -> onReject(item.id, reason) },
                    onResubmit = { onResubmit(item) }
                )
            }
        }

        item { Spacer(modifier = Modifier.height(12.dp)) }
    }
}

@Composable
private fun ApprovalQueueCard(
    item: ApprovalItem,
    perspective: ApprovalPerspective,
    onApprove: () -> Unit,
    onReject: (String) -> Unit,
    onResubmit: () -> Unit
) {
    var showRejectForm by remember(item.id) { mutableStateOf(false) }
    var rejectReason by remember(item.id) { mutableStateOf("") }

    val categoryBg = when (item.category) {
        ApprovalCategory.JOIN_REQUEST -> SoftSand
        ApprovalCategory.CONTRI_RENEWAL -> OliveSoft
        ApprovalCategory.EXPENSE -> TerracottaSoft
    }

    PaperCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("approval_card_${item.id}"),
        containerColor = LightPeachCream,
        contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
    ) {
        // Top row: Category Badge + Payment Source + Timestamp
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                StatusPillBadge(
                    text = item.category.label,
                    containerColor = categoryBg
                )
                item.paymentSource?.let { source ->
                    StatusPillBadge(
                        text = source.badgeText,
                        containerColor = if (source.badgeText == "Own") OliveSoft else SoftSand
                    )
                }
            }
            Text(
                text = item.timestampLabel,
                style = MaterialTheme.typography.labelSmall,
                color = EspressoMuted
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        // Main Details + Amount
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleMedium,
                    color = DeepEspresso
                )
                Text(
                    text = "${item.submittedByName} · ${item.subtitle}",
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )
            }

            item.amount?.let { amt ->
                Spacer(modifier = Modifier.width(12.dp))
                Text(
                    text = formatRupees(amt),
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                    color = DeepEspresso
                )
            }
        }

        // Attachment chip if receipt/screenshot attached
        if (item.hasAttachment && item.attachmentLabel != null) {
            Spacer(modifier = Modifier.height(10.dp))
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .background(SoftSand)
                    .border(1.dp, DeepEspresso, RoundedCornerShape(10.dp))
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.AttachFile,
                    contentDescription = null,
                    tint = DeepEspresso,
                    modifier = Modifier.size(15.dp)
                )
                Text(
                    text = item.attachmentLabel,
                    style = MaterialTheme.typography.labelSmall,
                    color = DeepEspresso
                )
            }
        }

        // Rejection reason callout when item is Rejected
        if (item.status == ApprovalStatus.REJECTED && !item.rejectionReason.isNullOrBlank()) {
            Spacer(modifier = Modifier.height(12.dp))
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(RustSoft)
                    .border(1.2.dp, DeepEspresso, RoundedCornerShape(12.dp))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Text(
                    text = "Rejection Reason",
                    style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                    color = RustAccent
                )
                Text(
                    text = item.rejectionReason,
                    style = MaterialTheme.typography.bodySmall,
                    color = DeepEspresso
                )
            }
        }

        // Action Bar based on Perspective & Status
        if (item.status == ApprovalStatus.PENDING &&
            (perspective == ApprovalPerspective.ADMIN || perspective == ApprovalPerspective.SUB_ADMIN)
        ) {
            Spacer(modifier = Modifier.height(14.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                EditorialPillButton(
                    text = stringResource(R.string.action_approve),
                    onClick = onApprove,
                    style = EditorialButtonStyle.POSITIVE_OLIVE,
                    leadingIcon = Icons.Outlined.Check,
                    compact = true,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("approve_btn_${item.id}")
                )
                EditorialPillButton(
                    text = stringResource(R.string.action_reject),
                    onClick = { showRejectForm = !showRejectForm },
                    style = EditorialButtonStyle.REJECT_RUST,
                    leadingIcon = Icons.Outlined.Close,
                    compact = true,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("reject_btn_${item.id}")
                )
            }

            AnimatedVisibility(visible = showRejectForm) {
                Column(
                    modifier = Modifier.padding(top = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    EditorialTextField(
                        value = rejectReason,
                        onValueChange = { rejectReason = it },
                        label = "Rejection Reason",
                        placeholder = stringResource(R.string.reject_reason_hint),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("reject_reason_input_${item.id}")
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        EditorialPillButton(
                            text = stringResource(R.string.action_cancel),
                            onClick = { showRejectForm = false },
                            style = EditorialButtonStyle.SECONDARY_CREAM,
                            compact = true,
                            modifier = Modifier.weight(1f)
                        )
                        EditorialPillButton(
                            text = stringResource(R.string.action_confirm_reject),
                            onClick = {
                                onReject(rejectReason)
                                showRejectForm = false
                                rejectReason = ""
                            },
                            style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                            compact = true,
                            modifier = Modifier
                                .weight(1f)
                                .testTag("confirm_reject_btn_${item.id}")
                        )
                    }
                }
            }
        } else if (perspective == ApprovalPerspective.MEMBER && item.status == ApprovalStatus.REJECTED) {
            Spacer(modifier = Modifier.height(14.dp))
            EditorialPillButton(
                text = stringResource(R.string.action_edit_resubmit),
                onClick = onResubmit,
                style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                leadingIcon = Icons.Outlined.Edit,
                compact = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("resubmit_btn_${item.id}")
            )
        } else if (perspective == ApprovalPerspective.MEMBER && item.status == ApprovalStatus.PENDING) {
            Spacer(modifier = Modifier.height(12.dp))
            StatusPillBadge(
                text = if (item.isAdminSubmission) "Awaiting Sub-Admin Check" else "Awaiting Admin Approval",
                containerColor = SoftSand
            )
        }
    }
}
