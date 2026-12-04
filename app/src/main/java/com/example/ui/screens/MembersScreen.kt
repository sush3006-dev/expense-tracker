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
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.MemberMonthlySummary
import com.example.data.MemberRole
import com.example.ui.components.MemberAvatarCircle
import com.example.ui.components.PaperCard
import com.example.ui.components.StatusPillBadge
import com.example.ui.components.formatRupees
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSage
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.RustSoft
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmTerracotta

@Composable
fun MembersScreen(
    activeMonth: String,
    memberSummaries: List<MemberMonthlySummary>,
    expandedMemberId: String?,
    onToggleExpand: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = FlatPoolTokens.SpaceXl,
            vertical = FlatPoolTokens.SpaceLg
        ),
        verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)
    ) {
        item(key = "members_header") {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${stringResource(R.string.members_title)} (${memberSummaries.size})",
                        style = MaterialTheme.typography.headlineSmall,
                        color = DeepEspresso
                    )
                    StatusPillBadge(
                        text = "$activeMonth 2026",
                        containerColor = SoftSand
                    )
                }
                Text(
                    text = stringResource(R.string.members_subtitle),
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )
            }
        }

        items(memberSummaries, key = { it.flatmate.id }) { summary ->
            val isExpanded = summary.flatmate.id == expandedMemberId
            MemberTransparencyCard(
                summary = summary,
                expanded = isExpanded,
                onClick = { onToggleExpand(summary.flatmate.id) }
            )
        }

        item { Spacer(modifier = Modifier.height(12.dp)) }
    }
}

@Composable
private fun MemberTransparencyCard(
    summary: MemberMonthlySummary,
    expanded: Boolean,
    onClick: () -> Unit
) {
    val member = summary.flatmate
    val roleBg = when (member.role) {
        MemberRole.ADMIN -> TerracottaSoft
        MemberRole.SUB_ADMIN -> OliveSoft
        MemberRole.MEMBER -> SoftSand
    }
    val balanceBg = if (summary.remainingBalance >= 0) OliveSoft else RustSoft

    PaperCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("member_card_${member.id}"),
        containerColor = if (expanded) LightPeachCream else LightPeachCream,
        contentPadding = PaddingValues(FlatPoolTokens.SpaceLg),
        onClick = onClick
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            MemberAvatarCircle(
                initials = member.initials,
                colorIndex = member.avatarColorIndex
            )

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = member.name,
                        style = MaterialTheme.typography.titleMedium,
                        color = DeepEspresso
                    )
                    StatusPillBadge(
                        text = member.role.label,
                        containerColor = roleBg
                    )
                }
                Text(
                    text = "${member.room} · Spent ${formatRupees(summary.totalExpense)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )
            }

            Column(horizontalAlignment = Alignment.End) {
                StatusPillBadge(
                    text = formatRupees(summary.remainingBalance),
                    containerColor = balanceBg
                )
                Spacer(modifier = Modifier.height(4.dp))
                Icon(
                    imageVector = if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                    contentDescription = if (expanded) "Collapse member details" else "Expand member details",
                    tint = DeepEspresso,
                    modifier = Modifier.size(20.dp)
                )
            }
        }

        AnimatedVisibility(
            visible = expanded,
            enter = fadeIn() + expandVertically(),
            exit = fadeOut() + shrinkVertically()
        ) {
            Column(modifier = Modifier.padding(top = FlatPoolTokens.SpaceMd)) {
                HorizontalDivider(
                    thickness = 1.dp,
                    color = DeepEspresso.copy(alpha = 0.25f)
                )
                Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))

                // Soft sand inner breakdown container with all 5 transparent metrics
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(SoftSand)
                        .border(1.2.dp, DeepEspresso, RoundedCornerShape(14.dp))
                        .padding(FlatPoolTokens.SpaceMd),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    MemberMetricRow(
                        label = stringResource(R.string.member_original_contri),
                        value = formatRupees(summary.originalContri)
                    )
                    MemberMetricRow(
                        label = stringResource(R.string.member_contri_expense),
                        value = formatRupees(summary.contriExpense),
                        accent = WarmTerracotta
                    )
                    MemberMetricRow(
                        label = stringResource(R.string.member_own_expense),
                        value = formatRupees(summary.ownExpense)
                    )
                    MemberMetricRow(
                        label = stringResource(R.string.member_total_expense),
                        value = formatRupees(summary.totalExpense),
                        bold = true
                    )
                    HorizontalDivider(
                        thickness = 1.dp,
                        color = DeepEspresso.copy(alpha = 0.2f)
                    )
                    MemberMetricRow(
                        label = stringResource(R.string.member_remaining_balance),
                        value = formatRupees(summary.remainingBalance),
                        accent = if (summary.remainingBalance >= 0) OliveSage else WarmTerracotta,
                        bold = true
                    )
                }

                // Clean visual pool usage bar
                val utilization = if (summary.originalContri > 0) {
                    (summary.contriExpense.toFloat() / summary.originalContri.toFloat()).coerceIn(0f, 1f)
                } else {
                    0f
                }
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Contri Used",
                        style = MaterialTheme.typography.labelSmall,
                        color = EspressoMuted
                    )
                    Text(
                        text = "${(utilization * 100).toInt()}%",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                        color = DeepEspresso
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(10.dp)
                        .clip(CircleShape)
                        .background(SoftSand)
                        .border(1.dp, DeepEspresso, CircleShape)
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(utilization.coerceAtLeast(0.04f))
                            .fillMaxHeight()
                            .clip(CircleShape)
                            .background(if (utilization > 0.85f) WarmTerracotta else OliveSage)
                    )
                }
            }
        }
    }
}

@Composable
private fun MemberMetricRow(
    label: String,
    value: String,
    accent: androidx.compose.ui.graphics.Color = DeepEspresso,
    bold: Boolean = false
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = if (bold) {
                MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
            } else {
                MaterialTheme.typography.bodySmall
            },
            color = if (bold) DeepEspresso else EspressoMuted
        )
        Text(
            text = value,
            style = MaterialTheme.typography.titleSmall.copy(
                fontWeight = if (bold) FontWeight.ExtraBold else FontWeight.SemiBold
            ),
            color = accent
        )
    }
}
