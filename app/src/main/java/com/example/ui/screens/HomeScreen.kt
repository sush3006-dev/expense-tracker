package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.CommonPoolSummary
import com.example.data.FlatCommunityInfo
import com.example.data.LedgerEntry
import com.example.data.LedgerType
import com.example.ui.components.CompactMonthPillToggle
import com.example.ui.components.EditorialButtonStyle
import com.example.ui.components.EditorialPillButton
import com.example.ui.components.PaperCard
import com.example.ui.components.StatusPillBadge
import com.example.ui.components.formatRupees
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSage
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmTerracotta

@Composable
fun HomeScreen(
    community: FlatCommunityInfo,
    poolSummary: CommonPoolSummary,
    ledgerEntries: List<LedgerEntry>,
    show27thBanner: Boolean,
    onSelectMonth: (String) -> Unit,
    onDismiss27thBanner: () -> Unit,
    onRenewContriClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = FlatPoolTokens.SpaceXl,
            vertical = FlatPoolTokens.SpaceLg
        ),
        verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceLg)
    ) {
        // Header + Reference-styled Month Pill Toggle
        item(key = "home_header") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = community.name,
                        style = MaterialTheme.typography.headlineSmall,
                        color = DeepEspresso,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "${community.activeMonth} 2026 · 6 Flatmates",
                        style = MaterialTheme.typography.bodySmall,
                        color = EspressoMuted
                    )
                }
                Spacer(modifier = Modifier.width(8.dp))
                CompactMonthPillToggle(
                    months = community.availableMonths,
                    selectedMonth = community.activeMonth,
                    onSelectMonth = onSelectMonth
                )
            }
        }

        // 27th-of-Month Dismissible Alert Banner
        item(key = "banner_27th") {
            AnimatedVisibility(
                visible = show27thBanner,
                enter = fadeIn() + expandVertically(),
                exit = fadeOut() + shrinkVertically()
            ) {
                PaperCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("banner_27th_card"),
                    containerColor = TerracottaSoft,
                    contentPadding = PaddingValues(FlatPoolTokens.SpaceMd)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(LightPeachCream)
                                .border(1.2.dp, DeepEspresso, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.NotificationsActive,
                                contentDescription = null,
                                tint = WarmTerracotta,
                                modifier = Modifier.size(18.dp)
                            )
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = stringResource(R.string.banner_27th_text),
                                style = MaterialTheme.typography.titleSmall,
                                color = DeepEspresso
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                            EditorialPillButton(
                                text = stringResource(R.string.action_renew_contri),
                                onClick = onRenewContriClick,
                                style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                                compact = true,
                                modifier = Modifier.testTag("banner_renew_contri_button")
                            )
                        }

                        IconButton(
                            onClick = onDismiss27thBanner,
                            modifier = Modifier
                                .size(36.dp)
                                .testTag("banner_dismiss_button")
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = stringResource(R.string.cd_dismiss_banner),
                                tint = DeepEspresso,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }

        // Common Pool Summary Card (4 clear metrics)
        item(key = "pool_summary_card") {
            CommonPoolSummaryCard(summary = poolSummary)
        }

        // Approved Ledger Section Header
        item(key = "ledger_header") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = stringResource(R.string.ledger_title),
                    style = MaterialTheme.typography.titleLarge,
                    color = DeepEspresso
                )
                StatusPillBadge(
                    text = "${ledgerEntries.size} entries",
                    containerColor = SoftSand
                )
            }
        }

        // Approved Ledger Chronological Feed
        if (ledgerEntries.isEmpty()) {
            item(key = "ledger_empty") {
                PaperCard(
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = LightPeachCream
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.ReceiptLong,
                            contentDescription = null,
                            tint = EspressoMuted,
                            modifier = Modifier.size(32.dp)
                        )
                        Text(
                            text = stringResource(R.string.ledger_empty),
                            style = MaterialTheme.typography.bodyMedium,
                            color = EspressoMuted
                        )
                    }
                }
            }
        } else {
            items(ledgerEntries, key = { it.id }) { entry ->
                LedgerEntryRowCard(entry = entry)
            }
        }

        item { Spacer(modifier = Modifier.height(12.dp)) }
    }
}

@Composable
private fun CommonPoolSummaryCard(
    summary: CommonPoolSummary
) {
    PaperCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("common_pool_summary_card"),
        containerColor = LightPeachCream,
        contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = stringResource(R.string.summary_title),
                style = MaterialTheme.typography.titleMedium,
                color = DeepEspresso
            )
            StatusPillBadge(
                text = "Pool Active",
                containerColor = OliveSoft
            )
        }

        Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))

        // Row 1: Original Common Contri & Total Contri Spent
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)
        ) {
            SummaryMetricTile(
                label = stringResource(R.string.metric_original_contri),
                value = formatRupees(summary.originalCommonContri),
                tileBackground = SoftSand,
                valueColor = DeepEspresso,
                modifier = Modifier.weight(1f)
            )
            SummaryMetricTile(
                label = stringResource(R.string.metric_contri_spent),
                value = formatRupees(summary.totalContriSpent),
                tileBackground = SoftSand,
                valueColor = WarmTerracotta,
                modifier = Modifier.weight(1f)
            )
        }

        Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))

        // Row 2: Total Own Spent & Remaining Pool Balance
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)
        ) {
            SummaryMetricTile(
                label = stringResource(R.string.metric_own_spent),
                value = formatRupees(summary.totalOwnSpent),
                tileBackground = SoftSand,
                valueColor = DeepEspresso,
                modifier = Modifier.weight(1f)
            )
            SummaryMetricTile(
                label = stringResource(R.string.metric_remaining_balance),
                value = formatRupees(summary.remainingPoolBalance),
                tileBackground = OliveSoft,
                valueColor = DeepEspresso,
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
private fun SummaryMetricTile(
    label: String,
    value: String,
    tileBackground: Color,
    valueColor: Color,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(tileBackground)
            .border(1.2.dp, DeepEspresso, RoundedCornerShape(14.dp))
            .padding(horizontal = 12.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = EspressoMuted,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
        )
        Text(
            text = value,
            style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
            color = valueColor,
            maxLines = 1
        )
    }
}

@Composable
private fun LedgerEntryRowCard(
    entry: LedgerEntry
) {
    val (badgeBg, badgeTextColor) = when (entry.type) {
        LedgerType.CONTRI -> TerracottaSoft to DeepEspresso
        LedgerType.OWN -> OliveSoft to DeepEspresso
        LedgerType.REFILL -> OliveSage to LightPeachCream
    }
    val amountPrefix = if (entry.type == LedgerType.REFILL) "+" else ""

    PaperCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("ledger_entry_${entry.id}"),
        containerColor = LightPeachCream,
        cornerRadius = 14.dp,
        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Crisp date pill tile (echoing the warm date pills from the reference layout)
            val dateParts = entry.dateLabel.split(" ")
            Column(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .background(if (entry.type == LedgerType.REFILL) OliveSoft else SoftSand)
                    .border(1.2.dp, DeepEspresso, RoundedCornerShape(10.dp))
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = dateParts.getOrNull(1) ?: "",
                    style = MaterialTheme.typography.labelSmall,
                    color = EspressoMuted
                )
                Text(
                    text = dateParts.getOrNull(0) ?: entry.dateLabel,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                    color = DeepEspresso
                )
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Text(
                    text = entry.note,
                    style = MaterialTheme.typography.titleSmall,
                    color = DeepEspresso,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = entry.memberName,
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Column(
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = "$amountPrefix${formatRupees(entry.amount)}",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = if (entry.type == LedgerType.REFILL) OliveSage else DeepEspresso
                )
                StatusPillBadge(
                    text = entry.type.badgeText,
                    containerColor = badgeBg,
                    contentColor = badgeTextColor
                )
            }
        }
    }
}
