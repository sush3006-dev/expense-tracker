package com.example.ui.theme

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

object FlatPoolTokens {
    val BorderWidth = 1.5.dp
    val CardRadius = 16.dp
    val TileRadius = 14.dp
    val PillRadius = 999.dp

    val SpaceXs = 4.dp
    val SpaceSm = 8.dp
    val SpaceMd = 12.dp
    val SpaceLg = 16.dp
    val SpaceXl = 20.dp
    val SpaceXxl = 24.dp

    val CardShape = RoundedCornerShape(CardRadius)
    val TileShape = RoundedCornerShape(TileRadius)
    val PillShape = CircleShape
}

private val FlatPoolColorScheme = lightColorScheme(
    primary = WarmTerracotta,
    onPrimary = CreamWhite,
    primaryContainer = TerracottaSoft,
    onPrimaryContainer = DeepEspresso,
    secondary = OliveSage,
    onSecondary = CreamWhite,
    secondaryContainer = OliveSoft,
    onSecondaryContainer = DeepEspresso,
    tertiary = WarmSandDeep,
    onTertiary = DeepEspresso,
    background = PaperCream,
    onBackground = DeepEspresso,
    surface = LightPeachCream,
    onSurface = DeepEspresso,
    surfaceVariant = SoftSand,
    onSurfaceVariant = EspressoMuted,
    outline = DeepEspresso,
    outlineVariant = WarmSandDeep,
    error = RustAccent,
    onError = CreamWhite,
    errorContainer = RustSoft,
    onErrorContainer = DeepEspresso
)

val FlatPoolShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun FlatPoolTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = FlatPoolColorScheme,
        typography = FlatPoolTypography,
        shapes = FlatPoolShapes,
        content = content
    )
}
