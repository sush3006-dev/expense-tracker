package com.example.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.TaskAlt
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.AppTab
import com.example.ui.theme.CreamWhite
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSage
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.PaperCream
import com.example.ui.theme.RustAccent
import com.example.ui.theme.RustSoft
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmSandDeep
import com.example.ui.theme.WarmTerracotta
import kotlin.math.abs

fun formatRupees(amount: Int): String {
    val isNegative = amount < 0
    val digits = abs(amount).toString()
    val formatted = if (digits.length <= 3) {
        digits
    } else {
        val lastThree = digits.takeLast(3)
        val remaining = digits.dropLast(3)
        val grouped = remaining.reversed().chunked(2).joinToString(",").reversed()
        "$grouped,$lastThree"
    }
    return if (isNegative) "-₹$formatted" else "₹$formatted"
}

@Composable
fun PaperCard(
    modifier: Modifier = Modifier,
    containerColor: Color = LightPeachCream,
    cornerRadius: Dp = FlatPoolTokens.CardRadius,
    borderColor: Color = DeepEspresso,
    contentPadding: PaddingValues = PaddingValues(FlatPoolTokens.SpaceLg),
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val shape = RoundedCornerShape(cornerRadius)
    Surface(
        modifier = modifier
            .then(
                if (onClick != null) {
                    Modifier
                        .clip(shape)
                        .clickable(onClick = onClick)
                } else {
                    Modifier
                }
            ),
        shape = shape,
        color = containerColor,
        border = BorderStroke(FlatPoolTokens.BorderWidth, borderColor)
    ) {
        Column(
            modifier = Modifier.padding(contentPadding),
            content = content
        )
    }
}

/**
 * Reference-faithful pill segmented toggle (like the `Week | Month` pill control).
 */
@Composable
fun <T> EditorialPillToggle(
    options: List<T>,
    selectedOption: T,
    labelProvider: (T) -> String,
    onSelect: (T) -> Unit,
    modifier: Modifier = Modifier,
    containerColor: Color = SoftSand,
    selectedFillColor: Color = LightPeachCream,
    selectedTextColor: Color = DeepEspresso,
    testTagPrefix: String = "pill_toggle"
) {
    Row(
        modifier = modifier
            .clip(CircleShape)
            .background(containerColor)
            .border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape)
            .padding(3.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        options.forEach { option ->
            val isSelected = option == selectedOption
            val bgColor by animateColorAsState(
                targetValue = if (isSelected) selectedFillColor else Color.Transparent,
                label = "pill_bg"
            )
            val txtColor by animateColorAsState(
                targetValue = if (isSelected) selectedTextColor else EspressoMuted,
                label = "pill_text"
            )
            Box(
                modifier = Modifier
                    .weight(1f, fill = true)
                    .defaultMinSize(minHeight = 38.dp)
                    .clip(CircleShape)
                    .background(bgColor)
                    .then(
                        if (isSelected) {
                            Modifier.border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape)
                        } else {
                            Modifier
                        }
                    )
                    .clickable(role = Role.Tab) { onSelect(option) }
                    .padding(horizontal = 12.dp, vertical = 7.dp)
                    .testTag("${testTagPrefix}_${labelProvider(option).lowercase().replace(" ", "_")}"),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = labelProvider(option),
                    style = MaterialTheme.typography.labelLarge.copy(
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                    ),
                    color = txtColor,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

/**
 * Compact header pill toggle (auto-width, styled exactly like `Week | Month`).
 */
@Composable
fun CompactMonthPillToggle(
    months: List<String>,
    selectedMonth: String,
    onSelectMonth: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .clip(CircleShape)
            .background(SoftSand)
            .border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape)
            .padding(3.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        months.forEach { month ->
            val isSelected = month == selectedMonth
            Box(
                modifier = Modifier
                    .defaultMinSize(minWidth = 48.dp, minHeight = 34.dp)
                    .clip(CircleShape)
                    .background(if (isSelected) LightPeachCream else Color.Transparent)
                    .then(
                        if (isSelected) {
                            Modifier.border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape)
                        } else {
                            Modifier
                        }
                    )
                    .clickable(role = Role.Tab) { onSelectMonth(month) }
                    .padding(horizontal = 12.dp, vertical = 6.dp)
                    .testTag("month_pill_${month.lowercase()}"),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = month,
                    style = MaterialTheme.typography.labelMedium.copy(
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                    ),
                    color = if (isSelected) DeepEspresso else EspressoMuted
                )
            }
        }
    }
}

enum class EditorialButtonStyle {
    PRIMARY_TERRACOTTA,
    SECONDARY_CREAM,
    POSITIVE_OLIVE,
    REJECT_RUST
}

@Composable
fun EditorialPillButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    style: EditorialButtonStyle = EditorialButtonStyle.PRIMARY_TERRACOTTA,
    leadingIcon: ImageVector? = null,
    enabled: Boolean = true,
    compact: Boolean = false
) {
    val (bg, fg) = when (style) {
        EditorialButtonStyle.PRIMARY_TERRACOTTA -> WarmTerracotta to CreamWhite
        EditorialButtonStyle.SECONDARY_CREAM -> LightPeachCream to DeepEspresso
        EditorialButtonStyle.POSITIVE_OLIVE -> OliveSage to CreamWhite
        EditorialButtonStyle.REJECT_RUST -> RustSoft to RustAccent
    }
    Button(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier.defaultMinSize(minHeight = if (compact) 42.dp else 50.dp),
        shape = CircleShape,
        border = BorderStroke(
            width = FlatPoolTokens.BorderWidth,
            color = if (enabled) DeepEspresso else EspressoMuted.copy(alpha = 0.5f)
        ),
        colors = ButtonDefaults.buttonColors(
            containerColor = bg,
            contentColor = fg,
            disabledContainerColor = SoftSand,
            disabledContentColor = EspressoMuted
        ),
        contentPadding = if (compact) {
            PaddingValues(horizontal = 14.dp, vertical = 8.dp)
        } else {
            PaddingValues(horizontal = 20.dp, vertical = 12.dp)
        },
        elevation = ButtonDefaults.buttonElevation(
            defaultElevation = 0.dp,
            pressedElevation = 0.dp
        )
    ) {
        if (leadingIcon != null) {
            Icon(
                imageVector = leadingIcon,
                contentDescription = null,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
        }
        Text(
            text = text,
            style = if (compact) MaterialTheme.typography.labelMedium else MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
fun EditorialTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    singleLine: Boolean = true,
    leadingText: String? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    visualTransformation: VisualTransformation = VisualTransformation.None
) {
    Column(modifier = modifier) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = DeepEspresso,
            modifier = Modifier.padding(start = 4.dp, bottom = 6.dp)
        )
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = Modifier
                .fillMaxWidth()
                .border(
                    width = FlatPoolTokens.BorderWidth,
                    color = DeepEspresso,
                    shape = FlatPoolTokens.TileShape
                ),
            placeholder = {
                if (placeholder.isNotEmpty()) {
                    Text(
                        text = placeholder,
                        style = MaterialTheme.typography.bodyMedium,
                        color = EspressoMuted.copy(alpha = 0.7f)
                    )
                }
            },
            prefix = leadingText?.let {
                {
                    Text(
                        text = it,
                        style = MaterialTheme.typography.titleMedium,
                        color = DeepEspresso,
                        fontWeight = FontWeight.Bold
                    )
                }
            },
            singleLine = singleLine,
            shape = FlatPoolTokens.TileShape,
            textStyle = MaterialTheme.typography.bodyLarge.copy(color = DeepEspresso),
            keyboardOptions = keyboardOptions,
            visualTransformation = visualTransformation,
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = LightPeachCream,
                unfocusedContainerColor = LightPeachCream,
                focusedBorderColor = Color.Transparent,
                unfocusedBorderColor = Color.Transparent,
                cursorColor = WarmTerracotta
            )
        )
    }
}

@Composable
fun StatusPillBadge(
    text: String,
    containerColor: Color,
    contentColor: Color = DeepEspresso,
    modifier: Modifier = Modifier,
    outlined: Boolean = true
) {
    Box(
        modifier = modifier
            .clip(CircleShape)
            .background(containerColor)
            .then(
                if (outlined) {
                    Modifier.border(1.dp, DeepEspresso, CircleShape)
                } else {
                    Modifier
                }
            )
            .padding(horizontal = 10.dp, vertical = 4.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
            color = contentColor,
            maxLines = 1
        )
    }
}

@Composable
fun MemberAvatarCircle(
    initials: String,
    colorIndex: Int,
    modifier: Modifier = Modifier,
    size: Dp = 44.dp
) {
    val palette = listOf(
        TerracottaSoft,
        OliveSoft,
        SoftSand,
        WarmTerracotta.copy(alpha = 0.35f),
        OliveSage.copy(alpha = 0.35f),
        WarmSandDeep
    )
    val bg = palette[colorIndex % palette.size]
    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(bg)
            .border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = initials,
            style = MaterialTheme.typography.labelLarge.copy(
                fontWeight = FontWeight.Bold,
                fontSize = if (size >= 52.dp) 18.sp else 14.sp
            ),
            color = DeepEspresso
        )
    }
}

/**
 * Dashed espresso-brown upload dropzone for optional bill photos / UPI screenshots.
 */
@Composable
fun DashedUploadBox(
    title: String,
    subtitle: String,
    selectedFileLabel: String?,
    onClick: () -> Unit,
    onClear: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val dashEffect = PathEffect.dashPathEffect(floatArrayOf(16f, 12f), 0f)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 76.dp)
            .clip(FlatPoolTokens.TileShape)
            .background(if (selectedFileLabel != null) OliveSoft.copy(alpha = 0.55f) else SoftSand.copy(alpha = 0.5f))
            .drawBehind {
                drawRoundRect(
                    color = DeepEspresso,
                    style = Stroke(width = 1.5.dp.toPx(), pathEffect = dashEffect),
                    cornerRadius = CornerRadius(14.dp.toPx(), 14.dp.toPx())
                )
            }
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(LightPeachCream)
                    .border(1.2.dp, DeepEspresso, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (selectedFileLabel != null) Icons.Filled.CheckCircle else Icons.Outlined.CloudUpload,
                    contentDescription = title,
                    tint = if (selectedFileLabel != null) OliveSage else WarmTerracotta,
                    modifier = Modifier.size(20.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = selectedFileLabel ?: title,
                    style = MaterialTheme.typography.titleSmall,
                    color = DeepEspresso,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = if (selectedFileLabel != null) "Attached · Tap to replace" else subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )
            }
            if (selectedFileLabel != null && onClear != null) {
                StatusPillBadge(
                    text = "Remove",
                    containerColor = LightPeachCream,
                    modifier = Modifier.clickable(onClick = onClear)
                )
            }
        }
    }
}

/**
 * Minimal flat/home architectural line-art emblem in deep espresso brown (#4A3525),
 * styled for the cozy paper-editorial welcome & waiting screens (zero reference illustrations).
 */
@Composable
fun MinimalFlatLineArt(
    modifier: Modifier = Modifier,
    showClockBadge: Boolean = false
) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val strokePx = 2.6.dp.toPx()
        val thinStrokePx = 1.8.dp.toPx()
        val outline = Stroke(width = strokePx, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val thinOutline = Stroke(width = thinStrokePx, cap = StrokeCap.Round, join = StrokeJoin.Round)

        // Warm soft ground base oval
        drawOval(
            color = SoftSand,
            topLeft = Offset(w * 0.08f, h * 0.78f),
            size = Size(w * 0.84f, h * 0.14f)
        )

        // Left wing (olive tinted paper fill)
        val leftX = w * 0.17f
        val leftY = h * 0.34f
        val leftW = w * 0.24f
        val leftH = h * 0.48f
        drawRoundRect(
            color = OliveSoft,
            topLeft = Offset(leftX, leftY),
            size = Size(leftW, leftH),
            cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx())
        )
        drawRoundRect(
            color = DeepEspresso,
            topLeft = Offset(leftX, leftY),
            size = Size(leftW, leftH),
            cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
            style = outline
        )

        // Center apartment tower (warm cream fill)
        val midX = w * 0.37f
        val midY = h * 0.22f
        val midW = w * 0.30f
        val midH = h * 0.60f
        drawRoundRect(
            color = LightPeachCream,
            topLeft = Offset(midX, midY),
            size = Size(midW, midH),
            cornerRadius = CornerRadius(8.dp.toPx(), 8.dp.toPx())
        )
        drawRoundRect(
            color = DeepEspresso,
            topLeft = Offset(midX, midY),
            size = Size(midW, midH),
            cornerRadius = CornerRadius(8.dp.toPx(), 8.dp.toPx()),
            style = outline
        )

        // Slanted warm terracotta roof on top of center tower
        val roofPath = Path().apply {
            moveTo(midX - w * 0.04f, midY + h * 0.02f)
            lineTo(midX + midW * 0.50f, h * 0.08f)
            lineTo(midX + midW + w * 0.04f, midY + h * 0.02f)
            close()
        }
        drawPath(path = roofPath, color = WarmTerracotta)
        drawPath(path = roofPath, color = DeepEspresso, style = outline)

        // Right wing (soft sand fill)
        val rightX = w * 0.65f
        val rightY = h * 0.40f
        val rightW = w * 0.19f
        val rightH = h * 0.42f
        drawRoundRect(
            color = TerracottaSoft,
            topLeft = Offset(rightX, rightY),
            size = Size(rightW, rightH),
            cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx())
        )
        drawRoundRect(
            color = DeepEspresso,
            topLeft = Offset(rightX, rightY),
            size = Size(rightW, rightH),
            cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
            style = outline
        )

        // 6 flatmate window panes (2 on left, 2 on center, 2 on right — subtle nod to 6 flatmates!)
        val winRadius = CornerRadius(3.dp.toPx(), 3.dp.toPx())
        val windows = listOf(
            Offset(leftX + leftW * 0.28f, leftY + leftH * 0.18f),
            Offset(leftX + leftW * 0.28f, leftY + leftH * 0.48f),
            Offset(midX + midW * 0.20f, midY + midH * 0.16f),
            Offset(midX + midW * 0.56f, midY + midH * 0.16f),
            Offset(midX + midW * 0.20f, midY + midH * 0.40f),
            Offset(midX + midW * 0.56f, midY + midH * 0.40f),
            Offset(rightX + rightW * 0.26f, rightY + rightH * 0.20f),
            Offset(rightX + rightW * 0.26f, rightY + rightH * 0.52f)
        )
        windows.forEachIndexed { idx, pos ->
            val winW = if (idx in 2..5) midW * 0.24f else leftW * 0.42f
            val winH = h * 0.085f
            val fill = if (idx % 3 == 0) PaperCream else SoftSand
            drawRoundRect(
                color = fill,
                topLeft = pos,
                size = Size(winW, winH),
                cornerRadius = winRadius
            )
            drawRoundRect(
                color = DeepEspresso,
                topLeft = pos,
                size = Size(winW, winH),
                cornerRadius = winRadius,
                style = thinOutline
            )
        }

        // Front arched shared doorway
        val doorW = midW * 0.34f
        val doorH = midH * 0.28f
        val doorX = midX + (midW - doorW) / 2f
        val doorY = midY + midH - doorH
        drawRoundRect(
            color = OliveSage,
            topLeft = Offset(doorX, doorY),
            size = Size(doorW, doorH),
            cornerRadius = CornerRadius(doorW / 2f, doorW / 2f)
        )
        drawRoundRect(
            color = DeepEspresso,
            topLeft = Offset(doorX, doorY),
            size = Size(doorW, doorH),
            cornerRadius = CornerRadius(doorW / 2f, doorW / 2f),
            style = thinOutline
        )

        // Baseline stroke
        drawLine(
            color = DeepEspresso,
            start = Offset(w * 0.10f, h * 0.82f),
            end = Offset(w * 0.90f, h * 0.82f),
            strokeWidth = strokePx,
            cap = StrokeCap.Round
        )

        // Optional minimal clock badge for Waiting Approval state
        if (showClockBadge) {
            val badgeCenter = Offset(w * 0.78f, h * 0.24f)
            val badgeRadius = w * 0.11f
            drawCircle(color = LightPeachCream, radius = badgeRadius, center = badgeCenter)
            drawCircle(color = DeepEspresso, radius = badgeRadius, center = badgeCenter, style = outline)
            drawLine(
                color = WarmTerracotta,
                start = badgeCenter,
                end = Offset(badgeCenter.x, badgeCenter.y - badgeRadius * 0.52f),
                strokeWidth = thinStrokePx,
                cap = StrokeCap.Round
            )
            drawLine(
                color = DeepEspresso,
                start = badgeCenter,
                end = Offset(badgeCenter.x + badgeRadius * 0.42f, badgeCenter.y + badgeRadius * 0.16f),
                strokeWidth = thinStrokePx,
                cap = StrokeCap.Round
            )
        }
    }
}

/**
 * Custom 4-tab + Center `+` Quick Add editorial bottom bar respecting system navigation insets.
 */
@Composable
fun FlatPoolBottomBar(
    activeTab: AppTab,
    pendingApprovalsCount: Int,
    onSelectTab: (AppTab) -> Unit,
    onQuickAddClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .background(LightPeachCream)
    ) {
        // Top 1.5dp espresso border line
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(FlatPoolTokens.BorderWidth)
                .background(DeepEspresso)
                .align(Alignment.TopCenter)
        )

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            BottomNavItem(
                label = stringResource(R.string.nav_home),
                selectedIcon = Icons.Filled.Home,
                unselectedIcon = Icons.Outlined.Home,
                selected = activeTab == AppTab.HOME,
                badgeCount = 0,
                onClick = { onSelectTab(AppTab.HOME) },
                modifier = Modifier
                    .weight(1f)
                    .testTag("nav_home")
            )
            BottomNavItem(
                label = stringResource(R.string.nav_members),
                selectedIcon = Icons.Filled.Group,
                unselectedIcon = Icons.Outlined.Group,
                selected = activeTab == AppTab.MEMBERS,
                badgeCount = 0,
                onClick = { onSelectTab(AppTab.MEMBERS) },
                modifier = Modifier
                    .weight(1f)
                    .testTag("nav_members")
            )

            // Center Elevated `+` Quick Add Button
            Box(
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 4.dp),
                contentAlignment = Alignment.Center
            ) {
                Surface(
                    onClick = onQuickAddClick,
                    shape = CircleShape,
                    color = WarmTerracotta,
                    border = BorderStroke(FlatPoolTokens.BorderWidth, DeepEspresso),
                    modifier = Modifier
                        .size(54.dp)
                        .testTag("quick_add_fab")
                ) {
                    Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = stringResource(R.string.cd_quick_add),
                            tint = CreamWhite,
                            modifier = Modifier.size(28.dp)
                        )
                    }
                }
            }

            BottomNavItem(
                label = stringResource(R.string.nav_approvals),
                selectedIcon = Icons.Filled.TaskAlt,
                unselectedIcon = Icons.Outlined.TaskAlt,
                selected = activeTab == AppTab.APPROVALS,
                badgeCount = pendingApprovalsCount,
                onClick = { onSelectTab(AppTab.APPROVALS) },
                modifier = Modifier
                    .weight(1f)
                    .testTag("nav_approvals")
            )
            BottomNavItem(
                label = stringResource(R.string.nav_profile),
                selectedIcon = Icons.Filled.Person,
                unselectedIcon = Icons.Outlined.Person,
                selected = activeTab == AppTab.PROFILE,
                badgeCount = 0,
                onClick = { onSelectTab(AppTab.PROFILE) },
                modifier = Modifier
                    .weight(1f)
                    .testTag("nav_profile")
            )
        }
    }
}

@Composable
private fun BottomNavItem(
    label: String,
    selectedIcon: ImageVector,
    unselectedIcon: ImageVector,
    selected: Boolean,
    badgeCount: Int,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .defaultMinSize(minHeight = 52.dp)
            .clip(RoundedCornerShape(14.dp))
            .clickable(role = Role.Tab, onClick = onClick)
            .padding(vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(contentAlignment = Alignment.TopEnd) {
            Box(
                modifier = Modifier
                    .clip(CircleShape)
                    .background(if (selected) TerracottaSoft else Color.Transparent)
                    .then(
                        if (selected) {
                            Modifier.border(1.2.dp, DeepEspresso, CircleShape)
                        } else {
                            Modifier
                        }
                    )
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (selected) selectedIcon else unselectedIcon,
                    contentDescription = label,
                    tint = if (selected) DeepEspresso else EspressoMuted,
                    modifier = Modifier.size(22.dp)
                )
            }
            if (badgeCount > 0) {
                Box(
                    modifier = Modifier
                        .offset(x = 2.dp, y = (-3).dp)
                        .size(18.dp)
                        .clip(CircleShape)
                        .background(WarmTerracotta)
                        .border(1.2.dp, DeepEspresso, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = if (badgeCount > 9) "9+" else badgeCount.toString(),
                        style = MaterialTheme.typography.labelSmall.copy(
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        color = CreamWhite
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(3.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
            ),
            color = if (selected) DeepEspresso else EspressoMuted,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}
