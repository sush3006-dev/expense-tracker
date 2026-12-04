package com.example.ui.screens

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Login
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.FlatCommunityInfo
import com.example.data.Flatmate
import com.example.data.RoleMode
import com.example.ui.components.EditorialButtonStyle
import com.example.ui.components.EditorialPillButton
import com.example.ui.components.EditorialPillToggle
import com.example.ui.components.MemberAvatarCircle
import com.example.ui.components.PaperCard
import com.example.ui.components.StatusPillBadge
import com.example.ui.components.formatRupees
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmTerracotta

@Composable
fun ProfileScreen(
    currentUser: Flatmate,
    community: FlatCommunityInfo,
    roleMode: RoleMode,
    onRoleModeChange: (RoleMode) -> Unit,
    onCopyInviteCode: (String) -> Unit,
    onOpenSubAdminPreview: () -> Unit,
    onOpenOnboardingPreview: () -> Unit,
    modifier: Modifier = Modifier
) {
    val clipboardManager = LocalClipboardManager.current

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = FlatPoolTokens.SpaceXl,
            vertical = FlatPoolTokens.SpaceLg
        ),
        verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceLg)
    ) {
        item(key = "profile_header") {
            Text(
                text = stringResource(R.string.profile_title),
                style = MaterialTheme.typography.headlineSmall,
                color = DeepEspresso
            )
        }

        // Member Profile Card
        item(key = "profile_member_card") {
            PaperCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("profile_card"),
                containerColor = LightPeachCream,
                contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    MemberAvatarCircle(
                        initials = currentUser.initials,
                        colorIndex = currentUser.avatarColorIndex,
                        size = 56.dp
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
                                text = currentUser.name,
                                style = MaterialTheme.typography.titleLarge,
                                color = DeepEspresso
                            )
                            StatusPillBadge(
                                text = currentUser.role.label,
                                containerColor = TerracottaSoft
                            )
                        }
                        Text(
                            text = "${currentUser.room} · ${community.name}",
                            style = MaterialTheme.typography.bodySmall,
                            color = EspressoMuted
                        )
                        Text(
                            text = currentUser.email,
                            style = MaterialTheme.typography.bodySmall,
                            color = EspressoMuted
                        )
                    }
                }
            }
        }

        // Single-Account Role Mode Toggle (Member Mode / Admin Mode)
        item(key = "role_mode_card") {
            PaperCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("role_mode_card"),
                containerColor = LightPeachCream,
                contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
            ) {
                Text(
                    text = stringResource(R.string.role_mode_title),
                    style = MaterialTheme.typography.titleMedium,
                    color = DeepEspresso
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = stringResource(R.string.role_mode_subtitle),
                    style = MaterialTheme.typography.bodySmall,
                    color = EspressoMuted
                )
                Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))
                EditorialPillToggle(
                    options = RoleMode.entries,
                    selectedOption = roleMode,
                    labelProvider = { it.label },
                    onSelect = onRoleModeChange,
                    modifier = Modifier.fillMaxWidth(),
                    containerColor = SoftSand,
                    selectedFillColor = WarmTerracotta,
                    selectedTextColor = LightPeachCream,
                    testTagPrefix = "profile_role_mode"
                )
            }
        }

        // Flat Community 6-Digit Invite Code Card with Copy Button
        item(key = "invite_code_card") {
            PaperCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("invite_code_card"),
                containerColor = SoftSand,
                contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = stringResource(R.string.invite_code_title),
                            style = MaterialTheme.typography.titleMedium,
                            color = DeepEspresso
                        )
                        Text(
                            text = stringResource(R.string.invite_code_subtitle),
                            style = MaterialTheme.typography.bodySmall,
                            color = EspressoMuted
                        )
                    }
                }

                Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(LightPeachCream)
                        .border(FlatPoolTokens.BorderWidth, DeepEspresso, RoundedCornerShape(14.dp))
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = community.inviteCode.chunked(3).joinToString(" "),
                        style = MaterialTheme.typography.headlineMedium.copy(
                            letterSpacing = 3.sp,
                            fontWeight = FontWeight.ExtraBold
                        ),
                        color = DeepEspresso
                    )
                    EditorialPillButton(
                        text = stringResource(R.string.action_copy_code),
                        onClick = {
                            clipboardManager.setText(AnnotatedString(community.inviteCode))
                            onCopyInviteCode(community.inviteCode)
                        },
                        style = EditorialButtonStyle.POSITIVE_OLIVE,
                        leadingIcon = Icons.Outlined.ContentCopy,
                        compact = true,
                        modifier = Modifier.testTag("copy_invite_code_button")
                    )
                }
            }
        }

        // Flat Pool Details & Sub-Admin / Onboarding Previews
        item(key = "flat_settings_card") {
            PaperCard(
                modifier = Modifier.fillMaxWidth(),
                containerColor = LightPeachCream,
                contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
            ) {
                Text(
                    text = "Community Rules",
                    style = MaterialTheme.typography.titleMedium,
                    color = DeepEspresso
                )
                Spacer(modifier = Modifier.height(12.dp))
                SettingInfoRow(
                    label = "Monthly Contri per Flatmate",
                    value = formatRupees(community.monthlyContriPerMember)
                )
                HorizontalDivider(
                    modifier = Modifier.padding(vertical = 10.dp),
                    color = DeepEspresso.copy(alpha = 0.2f)
                )
                SettingInfoRow(
                    label = "Refill Reminder Day",
                    value = "27th of every month"
                )
                HorizontalDivider(
                    modifier = Modifier.padding(vertical = 10.dp),
                    color = DeepEspresso.copy(alpha = 0.2f)
                )
                SettingInfoRow(
                    label = "Maker-Checker Verification",
                    value = "Sub-Admin (Rohan K.)"
                )

                Spacer(modifier = Modifier.height(16.dp))

                EditorialPillButton(
                    text = stringResource(R.string.sub_admin_preview_label),
                    onClick = onOpenSubAdminPreview,
                    style = EditorialButtonStyle.SECONDARY_CREAM,
                    leadingIcon = Icons.Outlined.VerifiedUser,
                    compact = true,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("open_sub_admin_preview_btn")
                )

                Spacer(modifier = Modifier.height(10.dp))

                EditorialPillButton(
                    text = stringResource(R.string.action_open_onboarding),
                    onClick = onOpenOnboardingPreview,
                    style = EditorialButtonStyle.SECONDARY_CREAM,
                    leadingIcon = Icons.Outlined.Login,
                    compact = true,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("open_onboarding_preview_btn")
                )
            }
        }

        item { Spacer(modifier = Modifier.height(12.dp)) }
    }
}

@Composable
private fun SettingInfoRow(
    label: String,
    value: String
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = EspressoMuted
        )
        StatusPillBadge(
            text = value,
            containerColor = OliveSoft
        )
    }
}
