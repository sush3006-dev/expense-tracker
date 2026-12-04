package com.example

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.Crossfade
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.TaskAlt
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.AppTab
import com.example.data.ApprovalPerspective
import com.example.data.ApprovalStatus
import com.example.data.QuickAddTab
import com.example.ui.components.FlatPoolBottomBar
import com.example.ui.screens.ApprovalsScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.MembersScreen
import com.example.ui.screens.OnboardingScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.QuickAddModal
import com.example.ui.theme.CreamWhite
import com.example.ui.theme.DeepEspresso
import com.example.ui.theme.EspressoMuted
import com.example.ui.theme.FlatPoolTheme
import com.example.ui.theme.FlatPoolTokens
import com.example.ui.theme.LightPeachCream
import com.example.ui.theme.PaperCream
import com.example.ui.theme.TerracottaSoft
import com.example.ui.theme.WarmTerracotta
import com.example.viewmodel.FlatPoolViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        )
        setContent {
            FlatPoolTheme {
                FlatPoolApp()
            }
        }
    }
}

@Composable
fun FlatPoolApp(
    viewModel: FlatPoolViewModel = viewModel()
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(uiState.snackbarMessage) {
        val message = uiState.snackbarMessage
        if (message != null) {
            snackbarHostState.showSnackbar(
                message = message,
                duration = SnackbarDuration.Short
            )
            viewModel.clearMessage()
        }
    }

    if (uiState.isInOnboarding) {
        OnboardingScreen(
            step = uiState.onboardingStep,
            pendingJoinCode = uiState.pendingJoinCode,
            pendingJoinFlatName = uiState.pendingJoinFlatName,
            onStepChange = viewModel::setOnboardingStep,
            onCreateCommunity = viewModel::onCreateCommunity,
            onJoinCommunity = viewModel::onJoinCommunity,
            onEnterDemoDashboard = viewModel::enterDemoDashboard
        )
        return
    }

    BackHandler(enabled = uiState.activeTab != AppTab.HOME) {
        viewModel.selectTab(AppTab.HOME)
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(PaperCream)
    ) {
        val useNavRail = maxWidth >= 700.dp

        Scaffold(
            modifier = Modifier.fillMaxSize(),
            containerColor = PaperCream,
            contentWindowInsets = WindowInsets.statusBars,
            snackbarHost = {
                SnackbarHost(hostState = snackbarHostState) { data ->
                    Snackbar(
                        snackbarData = data,
                        shape = CircleShape,
                        containerColor = DeepEspresso,
                        contentColor = CreamWhite
                    )
                }
            },
            bottomBar = {
                if (!useNavRail) {
                    FlatPoolBottomBar(
                        activeTab = uiState.activeTab,
                        pendingApprovalsCount = uiState.pendingApprovalsCountForBadge,
                        onSelectTab = viewModel::selectTab,
                        onQuickAddClick = { viewModel.openQuickAdd(QuickAddTab.ADD_EXPENSE) }
                    )
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (useNavRail) {
                    FlatPoolNavRail(
                        activeTab = uiState.activeTab,
                        onSelectTab = viewModel::selectTab,
                        onQuickAddClick = { viewModel.openQuickAdd(QuickAddTab.ADD_EXPENSE) }
                    )
                }

                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.TopCenter
                ) {
                    Crossfade(
                        targetState = uiState.activeTab,
                        modifier = Modifier
                            .fillMaxSize()
                            .widthIn(max = 600.dp),
                        label = "main_tab_crossfade"
                    ) { tab ->
                        when (tab) {
                            AppTab.HOME -> HomeScreen(
                                community = uiState.community,
                                poolSummary = uiState.poolSummary,
                                ledgerEntries = uiState.currentMonthLedger,
                                show27thBanner = uiState.show27thBanner,
                                onSelectMonth = viewModel::selectMonth,
                                onDismiss27thBanner = viewModel::dismiss27thBanner,
                                onRenewContriClick = {
                                    viewModel.openQuickAdd(
                                        initialTab = QuickAddTab.PAY_CONTRI,
                                        prefillAmount = uiState.community.monthlyContriPerMember.toString()
                                    )
                                }
                            )

                            AppTab.MEMBERS -> MembersScreen(
                                activeMonth = uiState.community.activeMonth,
                                memberSummaries = uiState.memberSummaries,
                                expandedMemberId = uiState.expandedMemberId,
                                onToggleExpand = viewModel::toggleMemberExpanded
                            )

                            AppTab.APPROVALS -> ApprovalsScreen(
                                perspective = uiState.approvalPerspective,
                                pendingItems = uiState.filteredApprovals(
                                    uiState.approvalPerspective,
                                    ApprovalStatus.PENDING
                                ),
                                rejectedItems = uiState.filteredApprovals(
                                    uiState.approvalPerspective,
                                    ApprovalStatus.REJECTED
                                ),
                                onPerspectiveChange = viewModel::setApprovalPerspective,
                                onApprove = viewModel::onApprove,
                                onReject = viewModel::onReject,
                                onResubmit = viewModel::onResubmit
                            )

                            AppTab.PROFILE -> ProfileScreen(
                                currentUser = uiState.currentUser,
                                community = uiState.community,
                                roleMode = uiState.roleMode,
                                onRoleModeChange = viewModel::setRoleMode,
                                onCopyInviteCode = { code ->
                                    viewModel.showMessage("Invite code $code copied")
                                },
                                onOpenSubAdminPreview = {
                                    viewModel.setApprovalPerspective(ApprovalPerspective.SUB_ADMIN)
                                    viewModel.selectTab(AppTab.APPROVALS)
                                },
                                onOpenOnboardingPreview = viewModel::openOnboardingPreview
                            )
                        }
                    }
                }
            }
        }
    }

    if (uiState.isQuickAddOpen) {
        QuickAddModal(
            draft = uiState.quickAddDraft,
            defaultMonthlyContri = uiState.community.monthlyContriPerMember,
            onDismiss = viewModel::closeQuickAdd,
            onSubmitExpense = viewModel::onSubmitExpense,
            onPayContri = viewModel::onPayContri
        )
    }
}

@Composable
private fun FlatPoolNavRail(
    activeTab: AppTab,
    onSelectTab: (AppTab) -> Unit,
    onQuickAddClick: () -> Unit
) {
    Row(modifier = Modifier.fillMaxHeight()) {
        NavigationRail(
            containerColor = LightPeachCream,
            header = {
                Spacer(modifier = Modifier.height(12.dp))
                Surface(
                    onClick = onQuickAddClick,
                    shape = CircleShape,
                    color = WarmTerracotta,
                    border = BorderStroke(FlatPoolTokens.BorderWidth, DeepEspresso),
                    modifier = Modifier.size(52.dp)
                ) {
                    Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize()) {
                        Icon(
                            imageVector = Icons.Filled.Add,
                            contentDescription = stringResource(R.string.cd_quick_add),
                            tint = CreamWhite
                        )
                    }
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        ) {
            val items = listOf(
                Triple(AppTab.HOME, stringResource(R.string.nav_home), Icons.Filled.Home to Icons.Outlined.Home),
                Triple(AppTab.MEMBERS, stringResource(R.string.nav_members), Icons.Filled.Group to Icons.Outlined.Group),
                Triple(AppTab.APPROVALS, stringResource(R.string.nav_approvals), Icons.Filled.TaskAlt to Icons.Outlined.TaskAlt),
                Triple(AppTab.PROFILE, stringResource(R.string.nav_profile), Icons.Filled.Person to Icons.Outlined.Person)
            )
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items.forEach { (tab, label, icons) ->
                    val selected = activeTab == tab
                    NavigationRailItem(
                        selected = selected,
                        onClick = { onSelectTab(tab) },
                        icon = {
                            Icon(
                                imageVector = if (selected) icons.first else icons.second,
                                contentDescription = label
                            )
                        },
                        label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                        colors = NavigationRailItemDefaults.colors(
                            selectedIconColor = DeepEspresso,
                            selectedTextColor = DeepEspresso,
                            indicatorColor = TerracottaSoft,
                            unselectedIconColor = EspressoMuted,
                            unselectedTextColor = EspressoMuted
                        )
                    )
                }
            }
        }
        Box(
            modifier = Modifier
                .fillMaxHeight()
                .width(FlatPoolTokens.BorderWidth)
                .background(DeepEspresso)
        )
    }
}
