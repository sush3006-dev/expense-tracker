package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.AddHome
import androidx.compose.material.icons.outlined.Key
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.OnboardingStep
import com.example.ui.components.EditorialButtonStyle
import com.example.ui.components.EditorialPillButton
import com.example.ui.components.EditorialPillToggle
import com.example.ui.components.EditorialTextField
import com.example.ui.components.MinimalFlatLineArt
import com.example.ui.components.PaperCard
import com.example.ui.components.StatusPillBadge
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.OliveSoft
import com.example.ui.theme.PaperCream
import com.example.ui.theme.SoftSand
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmSandDeep
import com.example.ui.theme.WarmTerracotta

private enum class AuthMode(val label: String) {
    SIGN_UP("Sign Up"),
    LOG_IN("Log In")
}

private enum class CommunityAction(val label: String) {
    CREATE("Create Flat"),
    JOIN("Join with Code")
}

@Composable
fun OnboardingScreen(
    step: OnboardingStep,
    pendingJoinCode: String,
    pendingJoinFlatName: String,
    onStepChange: (OnboardingStep) -> Unit,
    onCreateCommunity: (flatName: String, monthlyTarget: Int, userName: String) -> Unit,
    onJoinCommunity: (inviteCode: String, userName: String) -> Unit,
    onEnterDemoDashboard: () -> Unit,
    modifier: Modifier = Modifier
) {
    BackHandler(enabled = step != OnboardingStep.WELCOME) {
        when (step) {
            OnboardingStep.WAITING_APPROVAL -> onStepChange(OnboardingStep.AUTH_AND_COMMUNITY)
            OnboardingStep.AUTH_AND_COMMUNITY -> onStepChange(OnboardingStep.WELCOME)
            OnboardingStep.WELCOME -> Unit
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(PaperCream),
        contentAlignment = Alignment.TopCenter
    ) {
        AnimatedContent(
            targetState = step,
            label = "onboarding_step_transition"
        ) { currentStep ->
            when (currentStep) {
                OnboardingStep.WELCOME -> WelcomeLandingContent(
                    onStartClick = { onStepChange(OnboardingStep.AUTH_AND_COMMUNITY) },
                    onPreviewDemoClick = onEnterDemoDashboard
                )

                OnboardingStep.AUTH_AND_COMMUNITY -> AuthAndCommunityContent(
                    onBack = { onStepChange(OnboardingStep.WELCOME) },
                    onCreateCommunity = onCreateCommunity,
                    onJoinCommunity = onJoinCommunity,
                    onPreviewDemoClick = onEnterDemoDashboard
                )

                OnboardingStep.WAITING_APPROVAL -> WaitingApprovalContent(
                    inviteCode = pendingJoinCode,
                    flatName = pendingJoinFlatName,
                    onBackToSetup = { onStepChange(OnboardingStep.AUTH_AND_COMMUNITY) },
                    onPreviewDashboard = onEnterDemoDashboard
                )
            }
        }
    }
}

@Composable
private fun WelcomeLandingContent(
    onStartClick: () -> Unit,
    onPreviewDemoClick: () -> Unit
) {
    Box(modifier = Modifier.fillMaxSize()) {
        // Warm organic paper hill backdrop inspired by the reference's calm warm gradient feel
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            val upperHill = Path().apply {
                moveTo(0f, h * 0.56f)
                quadraticTo(w * 0.28f, h * 0.48f, w * 0.62f, h * 0.55f)
                quadraticTo(w * 0.85f, h * 0.60f, w, h * 0.53f)
                lineTo(w, h)
                lineTo(0f, h)
                close()
            }
            drawPath(
                path = upperHill,
                brush = Brush.verticalGradient(
                    colors = listOf(SoftSand, WarmSandDeep),
                    startY = h * 0.48f,
                    endY = h
                )
            )

            val lowerHill = Path().apply {
                moveTo(0f, h * 0.72f)
                quadraticTo(w * 0.45f, h * 0.65f, w, h * 0.74f)
                lineTo(w, h)
                lineTo(0f, h)
                close()
            }
            drawPath(
                path = lowerHill,
                color = WarmTerracotta.copy(alpha = 0.42f)
            )
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 520.dp)
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(horizontal = FlatPoolTokens.SpaceXxl, vertical = FlatPoolTokens.SpaceXl),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.padding(top = 20.dp)
            ) {
                Text(
                    text = stringResource(R.string.app_name),
                    style = MaterialTheme.typography.displaySmall,
                    color = DeepEspresso
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = stringResource(R.string.welcome_subtitle),
                    style = MaterialTheme.typography.bodyLarge,
                    color = EspressoMuted,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 12.dp)
                )
            }

            // Minimal flat/home line-art emblem (replaces reference character cleanly)
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                MinimalFlatLineArt(
                    modifier = Modifier
                        .size(width = 248.dp, height = 216.dp)
                )

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    StatusPillBadge(text = "6 Flatmates", containerColor = LightPeachCream)
                    StatusPillBadge(text = "Common Pool", containerColor = OliveSoft)
                    StatusPillBadge(text = "Maker-Checker", containerColor = TerracottaSoft)
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Reference-style cream pill button with crisp 1.5dp espresso outline
                EditorialPillButton(
                    text = stringResource(R.string.welcome_start),
                    onClick = onStartClick,
                    style = EditorialButtonStyle.SECONDARY_CREAM,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("welcome_start_button")
                )

                Surface(
                    onClick = onPreviewDemoClick,
                    shape = CircleShape,
                    color = Color.Transparent,
                    modifier = Modifier.testTag("welcome_demo_shortcut")
                ) {
                    Text(
                        text = stringResource(R.string.welcome_preview_demo),
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                        color = DeepEspresso,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthAndCommunityContent(
    onBack: () -> Unit,
    onCreateCommunity: (flatName: String, monthlyTarget: Int, userName: String) -> Unit,
    onJoinCommunity: (inviteCode: String, userName: String) -> Unit,
    onPreviewDemoClick: () -> Unit
) {
    var authMode by rememberSaveable { mutableStateOf(AuthMode.SIGN_UP) }
    var communityAction by rememberSaveable { mutableStateOf(CommunityAction.CREATE) }
    var fullName by rememberSaveable { mutableStateOf("Aarav Mehta") }
    var emailOrPhone by rememberSaveable { mutableStateOf("aarav.mehta@cedarloft.in") }
    var password by rememberSaveable { mutableStateOf("••••••••") }
    var flatName by rememberSaveable { mutableStateOf("Flat 402 · Cedar Loft") }
    var monthlyContri by rememberSaveable { mutableStateOf("4000") }
    var inviteCode by rememberSaveable { mutableStateOf("482916") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 560.dp)
            .statusBarsPadding()
            .navigationBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = FlatPoolTokens.SpaceXl, vertical = FlatPoolTokens.SpaceMd),
        verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceLg)
    ) {
        // Top back header
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(
                onClick = onBack,
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(LightPeachCream)
                    .border(FlatPoolTokens.BorderWidth, DeepEspresso, CircleShape)
                    .testTag("onboarding_back_button")
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = "Back to welcome",
                    tint = DeepEspresso
                )
            }

            Text(
                text = stringResource(R.string.app_name),
                style = MaterialTheme.typography.headlineSmall,
                color = DeepEspresso
            )

            StatusPillBadge(
                text = "Demo",
                containerColor = SoftSand,
                modifier = Modifier
                    .clickable(onClick = onPreviewDemoClick)
                    .testTag("auth_skip_demo")
            )
        }

        // Auth Card (Log In / Sign Up)
        PaperCard(
            modifier = Modifier.fillMaxWidth(),
            containerColor = LightPeachCream,
            contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
        ) {
            EditorialPillToggle(
                options = AuthMode.entries,
                selectedOption = authMode,
                labelProvider = { it.label },
                onSelect = { authMode = it },
                modifier = Modifier.fillMaxWidth(),
                testTagPrefix = "auth_mode"
            )

            Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceLg))

            if (authMode == AuthMode.SIGN_UP) {
                EditorialTextField(
                    value = fullName,
                    onValueChange = { fullName = it },
                    label = stringResource(R.string.auth_name_label),
                    placeholder = "e.g. Aarav Mehta",
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("auth_name_input")
                )
                Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))
            }

            EditorialTextField(
                value = emailOrPhone,
                onValueChange = { emailOrPhone = it },
                label = stringResource(R.string.auth_email_label),
                placeholder = "you@email.com",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("auth_email_input")
            )

            Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))

            EditorialTextField(
                value = password,
                onValueChange = { password = it },
                label = stringResource(R.string.auth_password_label),
                placeholder = "Enter password",
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("auth_password_input")
            )
        }

        // Community Setup Card: Create Flat Community vs Join with 6-Digit Code
        Column(verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)) {
            Text(
                text = stringResource(R.string.community_choice_title),
                style = MaterialTheme.typography.titleLarge,
                color = DeepEspresso
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceMd)
            ) {
                CommunityOptionTile(
                    title = stringResource(R.string.create_flat_title),
                    subtitle = "Admin",
                    icon = Icons.Outlined.AddHome,
                    selected = communityAction == CommunityAction.CREATE,
                    onClick = { communityAction = CommunityAction.CREATE },
                    modifier = Modifier
                        .weight(1f)
                        .testTag("option_create_flat")
                )
                CommunityOptionTile(
                    title = stringResource(R.string.join_flat_title),
                    subtitle = "Member",
                    icon = Icons.Outlined.Key,
                    selected = communityAction == CommunityAction.JOIN,
                    onClick = { communityAction = CommunityAction.JOIN },
                    modifier = Modifier
                        .weight(1f)
                        .testTag("option_join_flat")
                )
            }

            PaperCard(
                modifier = Modifier.fillMaxWidth(),
                containerColor = SoftSand,
                contentPadding = PaddingValues(FlatPoolTokens.SpaceLg)
            ) {
                if (communityAction == CommunityAction.CREATE) {
                    Text(
                        text = stringResource(R.string.create_flat_subtitle),
                        style = MaterialTheme.typography.bodySmall,
                        color = EspressoMuted
                    )
                    Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))
                    EditorialTextField(
                        value = flatName,
                        onValueChange = { flatName = it },
                        label = stringResource(R.string.flat_name_label),
                        placeholder = "Flat 402 · Cedar Loft",
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("create_flat_name_input")
                    )
                    Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))
                    EditorialTextField(
                        value = monthlyContri,
                        onValueChange = { input -> monthlyContri = input.filter { it.isDigit() }.take(6) },
                        label = stringResource(R.string.monthly_contri_label),
                        placeholder = "4000",
                        leadingText = "₹ ",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("create_flat_contri_input")
                    )
                    Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceLg))
                    EditorialPillButton(
                        text = stringResource(R.string.action_create_community),
                        onClick = {
                            onCreateCommunity(
                                flatName,
                                monthlyContri.toIntOrNull() ?: 4000,
                                fullName
                            )
                        },
                        style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("create_community_submit")
                    )
                } else {
                    Text(
                        text = stringResource(R.string.join_flat_subtitle),
                        style = MaterialTheme.typography.bodySmall,
                        color = EspressoMuted
                    )
                    Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceMd))
                    EditorialTextField(
                        value = inviteCode,
                        onValueChange = { input -> inviteCode = input.filter { it.isDigit() }.take(6) },
                        label = stringResource(R.string.invite_code_input_label),
                        placeholder = "6-digit code (e.g. 482916)",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("join_code_input")
                    )
                    Spacer(modifier = Modifier.height(FlatPoolTokens.SpaceLg))
                    EditorialPillButton(
                        text = stringResource(R.string.action_request_join),
                        onClick = { onJoinCommunity(inviteCode, fullName) },
                        style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                        enabled = inviteCode.length == 6,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("join_community_submit")
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
    }
}

@Composable
private fun CommunityOptionTile(
    title: String,
    subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        onClick = onClick,
        shape = FlatPoolTokens.CardShape,
        color = if (selected) TerracottaSoft else LightPeachCream,
        border = BorderStroke(
            width = if (selected) 2.dp else FlatPoolTokens.BorderWidth,
            color = DeepEspresso
        ),
        modifier = modifier
    ) {
        Column(
            modifier = Modifier.padding(FlatPoolTokens.SpaceMd),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(if (selected) WarmTerracotta else SoftSand)
                        .border(1.2.dp, DeepEspresso, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = if (selected) LightPeachCream else DeepEspresso,
                        modifier = Modifier.size(18.dp)
                    )
                }
                StatusPillBadge(
                    text = subtitle,
                    containerColor = if (selected) LightPeachCream else SoftSand
                )
            }
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall,
                color = DeepEspresso
            )
        }
    }
}

@Composable
private fun WaitingApprovalContent(
    inviteCode: String,
    flatName: String,
    onBackToSetup: () -> Unit,
    onPreviewDashboard: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 520.dp)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = FlatPoolTokens.SpaceXxl, vertical = FlatPoolTokens.SpaceXl),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Spacer(modifier = Modifier.height(8.dp))

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(FlatPoolTokens.SpaceLg)
        ) {
            MinimalFlatLineArt(
                showClockBadge = true,
                modifier = Modifier.size(width = 210.dp, height = 185.dp)
            )

            StatusPillBadge(
                text = stringResource(R.string.waiting_badge),
                containerColor = TerracottaSoft
            )

            Text(
                text = stringResource(R.string.waiting_title),
                style = MaterialTheme.typography.headlineMedium,
                color = DeepEspresso,
                textAlign = TextAlign.Center
            )

            Text(
                text = stringResource(R.string.waiting_subtitle),
                style = MaterialTheme.typography.bodyMedium,
                color = EspressoMuted,
                textAlign = TextAlign.Center
            )

            PaperCard(
                modifier = Modifier.fillMaxWidth(),
                containerColor = LightPeachCream
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "Requested Community",
                            style = MaterialTheme.typography.labelSmall,
                            color = EspressoMuted
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = flatName,
                            style = MaterialTheme.typography.titleMedium,
                            color = DeepEspresso
                        )
                    }
                    StatusPillBadge(
                        text = "#${inviteCode.chunked(3).joinToString(" ")}",
                        containerColor = SoftSand
                    )
                }
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            EditorialPillButton(
                text = stringResource(R.string.waiting_preview_dashboard),
                onClick = onPreviewDashboard,
                style = EditorialButtonStyle.PRIMARY_TERRACOTTA,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("waiting_preview_dashboard_btn")
            )
            EditorialPillButton(
                text = stringResource(R.string.waiting_back),
                onClick = onBackToSetup,
                style = EditorialButtonStyle.SECONDARY_CREAM,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("waiting_back_btn")
            )
        }
    }
}
