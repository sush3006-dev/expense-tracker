package com.example.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.PaymentSource
import com.example.data.QuickAddDraft
import com.example.data.QuickAddTab
import com.example.ui.components.DashedUploadBox
import com.example.ui.components.EditorialButtonStyle
import com.example.ui.components.EditorialPillButton
import com.example.ui.components.EditorialPillToggle
import com.example.ui.components.EditorialTextField
import com.example.ui.components.StatusPillBadge
import com.example.ui.components.formatRupees
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.PaperCream
import com.example.ui.theme.SoftSand
import com.example.ui.theme.WarmTerracotta

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuickAddModal(
    draft: QuickAddDraft,
    defaultMonthlyContri: Int,
    onDismiss: () -> Unit,
    onSubmitExpense: (amount: Int, note: String, source: PaymentSource, attachmentUri: String?, editingId: String?) -> Unit,
    onPayContri: (amount: Int, attachmentUri: String?, editingId: String?) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var activeTab by remember(draft) { mutableStateOf(draft.initialTab) }
    var expenseAmount by remember(draft) { mutableStateOf(draft.initialAmount) }
    var expenseNote by remember(draft) { mutableStateOf(draft.initialNote) }
    var paymentSource by remember(draft) { mutableStateOf(draft.initialSource) }
    var billUri by remember(draft) { mutableStateOf<String?>(null) }

    var contriAmount by remember(draft) {
        mutableStateOf(
            if (draft.initialTab == QuickAddTab.PAY_CONTRI && draft.initialAmount.isNotEmpty()) {
                draft.initialAmount
            } else {
                defaultMonthlyContri.toString()
            }
        )
    }
    var upiUri by remember(draft) { mutableStateOf<String?>(null) }

    // Zero-permission Android Photo Picker for optional bill photo / UPI screenshot
    val billPhotoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            billUri = uri.toString()
        }
    }

    val upiPhotoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            upiUri = uri.toString()
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = PaperCream,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 6.dp)
                    .width(44.dp)
                    .height(5.dp)
                    .clip(CircleShape)
                    .background(DeepEspresso)
            )
        }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = FlatPoolTokens.SpaceXl, vertical = FlatPoolTokens.SpaceMd),
            verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceLg)
        ) {
            // Top Pill Toggle: Add Expense | Pay Contri
            EditorialPillToggle(
                options = QuickAddTab.entries,
                selectedOption = activeTab,
                labelProvider = { tab ->
                    when (tab) {
                        QuickAddTab.ADD_EXPENSE -> "Add Expense"
                        QuickAddTab.PAY_CONTRI -> "Pay Contri"
                    }
                },
                onSelect = { activeTab = it },
                modifier = Modifier.fillMaxWidth(),
                containerColor = SoftSand,
                selectedFillColor = WarmTerracotta,
                selectedTextColor = LightPeachCream,
                testTagPrefix = "quick_add_tab"
            )

            if (activeTab == QuickAddTab.ADD_EXPENSE) {
                val parsedAmount = expenseAmount.toIntOrNull() ?: 0
                val isValid = parsedAmount > 0 && expenseNote.isNotBlank()

                EditorialTextField(
                    value = expenseAmount,
                    onValueChange = { input -> expenseAmount = input.filter { it.isDigit() }.take(7) },
                    label = stringResource(R.string.label_amount_rupee),
                    placeholder = "0",
                    leadingText = "₹ ",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("expense_amount_input")
                )

                EditorialTextField(
                    value = expenseNote,
                    onValueChange = { expenseNote = it },
                    label = stringResource(R.string.label_item_note),
                    placeholder = "e.g. Milk, vegetables, Wi-Fi bill",
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("expense_note_input")
                )

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = stringResource(R.string.label_payment_source),
                        style = MaterialTheme.typography.labelMedium,
                        color = DeepEspresso,
                        modifier = Modifier.padding(start = 4.dp)
                    )
                    EditorialPillToggle(
                        options = PaymentSource.entries,
                        selectedOption = paymentSource,
                        labelProvider = { it.label },
                        onSelect = { paymentSource = it },
                        modifier = Modifier.fillMaxWidth(),
                        containerColor = SoftSand,
                        selectedFillColor = LightPeachCream,
                        testTagPrefix = "payment_source"
                    )
                }

                DashedUploadBox(
                    title = stringResource(R.string.upload_bill_photo),
                    subtitle = stringResource(R.string.upload_tap_hint),
                    selectedFileLabel = billUri?.let { "Bill_Photo_Selected.jpg" },
                    onClick = {
                        billPhotoPicker.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    },
                    onClear = { billUri = null },
                    modifier = Modifier.testTag("upload_bill_box")
                )

                EditorialPillButton(
                    text = if (draft.editingApprovalId != null) {
                        stringResource(R.string.action_update_resubmit)
                    } else {
                        stringResource(R.string.action_submit_approval)
                    },
                    onClick = {
                        onSubmitExpense(
                            parsedAmount,
                            expenseNote,
                            paymentSource,
                            billUri,
                            draft.editingApprovalId
                        )
                    },
                    enabled = isValid,
                    style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("submit_expense_button")
                )
            } else {
                val parsedContri = contriAmount.toIntOrNull() ?: 0
                val isValid = parsedContri > 0

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    EditorialTextField(
                        value = contriAmount,
                        onValueChange = { input -> contriAmount = input.filter { it.isDigit() }.take(7) },
                        label = stringResource(R.string.label_amount_rupee),
                        placeholder = defaultMonthlyContri.toString(),
                        leadingText = "₹ ",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("contri_amount_input")
                    )

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Quick fill:",
                            style = MaterialTheme.typography.labelSmall,
                            color = EspressoMuted
                        )
                        listOf(defaultMonthlyContri, defaultMonthlyContri / 2).forEach { preset ->
                            StatusPillBadge(
                                text = formatRupees(preset),
                                containerColor = if (contriAmount == preset.toString()) OliveSoft else SoftSand,
                                modifier = Modifier.clickable { contriAmount = preset.toString() }
                            )
                        }
                    }
                }

                DashedUploadBox(
                    title = stringResource(R.string.upload_upi_screenshot),
                    subtitle = stringResource(R.string.upload_tap_hint),
                    selectedFileLabel = upiUri?.let { "UPI_Screenshot_Selected.jpg" },
                    onClick = {
                        upiPhotoPicker.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    },
                    onClear = { upiUri = null },
                    modifier = Modifier.testTag("upload_upi_box")
                )

                EditorialPillButton(
                    text = stringResource(R.string.action_notify_admin),
                    onClick = {
                        onPayContri(parsedContri, upiUri, draft.editingApprovalId)
                    },
                    enabled = isValid,
                    style = EditorialButtonStyle.POSITIVE_OLIVE,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("notify_admin_button")
                )
            }

            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
