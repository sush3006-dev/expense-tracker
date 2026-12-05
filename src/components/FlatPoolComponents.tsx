import React from 'react';
import {
  ActivityIndicator,
  KeyboardTypeOptions,
  Pressable,
  ReturnKeyTypeOptions,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { Colors, Tokens, Typography } from '../theme/theme';
import { AppTab } from '../types/app';

interface PaperCardProps {
  children: React.ReactNode;
  containerColor?: string;
  cornerRadius?: number;
  borderColor?: string;
  padding?: number;
  paddingHorizontal?: number;
  paddingVertical?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function PaperCard({
  children,
  containerColor = Colors.lightPeachCream,
  cornerRadius = Tokens.cardRadius,
  borderColor = Colors.deepEspresso,
  padding = Tokens.spaceLg,
  paddingHorizontal,
  paddingVertical,
  onPress,
  style,
  testID,
}: PaperCardProps) {
  const cardStyle: ViewStyle = {
    backgroundColor: containerColor,
    borderRadius: cornerRadius,
    borderWidth: Tokens.borderWidth,
    borderColor,
    paddingHorizontal: paddingHorizontal ?? padding,
    paddingVertical: paddingVertical ?? padding,
    shadowColor: Colors.deepEspresso,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  };

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          pressed && { opacity: 0.75 },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={[cardStyle, style]}>
      {children}
    </View>
  );
}

interface EditorialPillToggleProps<T extends string> {
  options: readonly T[];
  selectedOption: T;
  labelProvider: (option: T) => string;
  onSelect: (option: T) => void;
  containerColor?: string;
  selectedFillColor?: string;
  selectedTextColor?: string;
  style?: StyleProp<ViewStyle>;
}

export function EditorialPillToggle<T extends string>({
  options,
  selectedOption,
  labelProvider,
  onSelect,
  containerColor = Colors.softSand,
  selectedFillColor = Colors.lightPeachCream,
  selectedTextColor = Colors.deepEspresso,
  style,
}: EditorialPillToggleProps<T>) {
  return (
    <View
      style={[
        styles.pillToggleContainer,
        { backgroundColor: containerColor },
        style,
      ]}
    >
      {options.map((option) => {
        const isSelected = option === selectedOption;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={[
              styles.pillToggleOption,
              isSelected && {
                backgroundColor: selectedFillColor,
                borderWidth: Tokens.borderWidth,
                borderColor: Colors.deepEspresso,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                Typography.labelLarge,
                {
                  fontWeight: isSelected ? '700' : '500',
                  color: isSelected ? selectedTextColor : Colors.espressoMuted,
                },
              ]}
            >
              {labelProvider(option)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface CompactMonthPillToggleProps {
  months: string[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
}

export function CompactMonthPillToggle({
  months,
  selectedMonth,
  onSelectMonth,
}: CompactMonthPillToggleProps) {
  return (
    <View style={styles.compactMonthContainer}>
      {months.map((month) => {
        const isSelected = month === selectedMonth;
        return (
          <Pressable
            key={month}
            onPress={() => onSelectMonth(month)}
            style={[
              styles.compactMonthItem,
              isSelected && {
                backgroundColor: Colors.lightPeachCream,
                borderWidth: Tokens.borderWidth,
                borderColor: Colors.deepEspresso,
              },
            ]}
          >
            <Text
              style={[
                Typography.labelMedium,
                {
                  fontWeight: isSelected ? '700' : '500',
                  color: isSelected ? Colors.deepEspresso : Colors.espressoMuted,
                },
              ]}
            >
              {month}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type EditorialButtonStyle =
  | 'PRIMARY_TERRACOTTA'
  | 'SECONDARY_CREAM'
  | 'POSITIVE_OLIVE'
  | 'REJECT_RUST';

interface EditorialPillButtonProps {
  text: string;
  onPress: () => void;
  variant?: EditorialButtonStyle;
  leadingIcon?: keyof typeof Ionicons.glyphMap;
  enabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EditorialPillButton({
  text,
  onPress,
  variant = 'PRIMARY_TERRACOTTA',
  leadingIcon,
  enabled = true,
  loading = false,
  compact = false,
  style,
  testID,
}: EditorialPillButtonProps) {
  const palette: Record<EditorialButtonStyle, { bg: string; fg: string }> = {
    PRIMARY_TERRACOTTA: { bg: Colors.warmTerracotta, fg: Colors.creamWhite },
    SECONDARY_CREAM: { bg: Colors.lightPeachCream, fg: Colors.deepEspresso },
    POSITIVE_OLIVE: { bg: Colors.oliveSage, fg: Colors.creamWhite },
    REJECT_RUST: { bg: Colors.rustSoft, fg: Colors.rustAccent },
  };
  const { bg, fg } = palette[variant];
  const isInteractive = enabled && !loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!isInteractive}
      style={({ pressed }) => [
        styles.pillButton,
        {
          minHeight: compact ? 42 : 50,
          paddingHorizontal: compact ? 14 : 20,
          paddingVertical: compact ? 8 : 12,
          backgroundColor: isInteractive ? bg : Colors.softSand,
          borderColor: isInteractive
            ? Colors.deepEspresso
            : 'rgba(74, 53, 37, 0.45)',
        },
        pressed && isInteractive && { opacity: 0.75 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={fg}
          style={{ marginRight: 6 }}
        />
      ) : leadingIcon ? (
        <Ionicons
          name={leadingIcon}
          size={18}
          color={isInteractive ? fg : Colors.espressoMuted}
          style={{ marginRight: 6 }}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          compact ? Typography.labelMedium : Typography.labelLarge,
          {
            fontWeight: '700',
            color: isInteractive ? fg : Colors.espressoMuted,
          },
        ]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

interface EditorialTextFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  label: string;
  placeholder?: string;
  leadingText?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  multiline?: boolean;
  editable?: boolean;
  maxLength?: number;
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EditorialTextField({
  value,
  onChangeText,
  label,
  placeholder = '',
  leadingText,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  multiline = false,
  editable = true,
  maxLength,
  returnKeyType,
  onSubmitEditing,
  style,
  testID,
}: EditorialTextFieldProps) {
  return (
    <View style={style}>
      <Text style={[Typography.labelMedium, styles.inputLabel]}>{label}</Text>
      <View style={styles.inputBox}>
        {leadingText ? (
          <Text
            style={[
              Typography.titleMedium,
              { fontWeight: '700', color: Colors.deepEspresso, marginRight: 2 },
            ]}
          >
            {leadingText}
          </Text>
        ) : null}
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(123, 96, 76, 0.65)"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          editable={editable}
          maxLength={maxLength}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          selectionColor={Colors.warmTerracotta}
          style={[Typography.bodyLarge, styles.textInput]}
        />
      </View>
    </View>
  );
}

interface StatusPillBadgeProps {
  text: string;
  containerColor: string;
  contentColor?: string;
  outlined?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function StatusPillBadge({
  text,
  containerColor,
  contentColor = Colors.deepEspresso,
  outlined = true,
  onPress,
  style,
}: StatusPillBadgeProps) {
  const badgeStyle: ViewStyle = {
    backgroundColor: containerColor,
    borderRadius: Tokens.pillRadius,
    borderWidth: outlined ? 1 : 0,
    borderColor: Colors.deepEspresso,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={[badgeStyle, style]}>
        <Text
          numberOfLines={1}
          style={[Typography.labelSmall, { fontWeight: '700', color: contentColor }]}
        >
          {text}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[badgeStyle, style]}>
      <Text
        numberOfLines={1}
        style={[Typography.labelSmall, { fontWeight: '700', color: contentColor }]}
      >
        {text}
      </Text>
    </View>
  );
}

interface MemberAvatarCircleProps {
  initials: string;
  colorIndex: number;
  size?: number;
}

const AVATAR_PALETTE = [
  Colors.terracottaSoft,
  Colors.oliveSoft,
  Colors.softSand,
  'rgba(217, 130, 69, 0.35)',
  'rgba(158, 155, 99, 0.35)',
  Colors.warmSandDeep,
];

export function MemberAvatarCircle({
  initials,
  colorIndex,
  size = 44,
}: MemberAvatarCircleProps) {
  const bg = AVATAR_PALETTE[Math.abs(colorIndex) % AVATAR_PALETTE.length];
  return (
    <View
      style={[
        styles.avatarCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        },
      ]}
    >
      <Text
        style={[
          Typography.labelLarge,
          {
            fontWeight: '700',
            fontSize: size >= 52 ? 18 : 14,
            color: Colors.deepEspresso,
          },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

interface DashedUploadBoxProps {
  title: string;
  subtitle: string;
  selectedFileLabel: string | null;
  attachedSubtitle?: string;
  removeLabel?: string;
  onPress: () => void;
  onClear?: () => void;
}

export function DashedUploadBox({
  title,
  subtitle,
  selectedFileLabel,
  attachedSubtitle = 'Attached',
  removeLabel = 'Remove',
  onPress,
  onClear,
}: DashedUploadBoxProps) {
  const hasFile = selectedFileLabel !== null;
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.dashedBox,
        {
          backgroundColor: hasFile
            ? 'rgba(227, 225, 196, 0.55)'
            : 'rgba(244, 222, 192, 0.5)',
        },
      ]}
    >
      <View style={styles.dashedIconCircle}>
        <Ionicons
          name={hasFile ? 'checkmark-circle' : 'cloud-upload-outline'}
          size={20}
          color={hasFile ? Colors.oliveSage : Colors.warmTerracotta}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={Typography.titleSmall}>
          {selectedFileLabel ?? title}
        </Text>
        <Text numberOfLines={1} style={Typography.bodySmall}>
          {hasFile ? attachedSubtitle : subtitle}
        </Text>
      </View>
      {hasFile && onClear && (
        <StatusPillBadge
          text={removeLabel}
          containerColor={Colors.lightPeachCream}
          onPress={onClear}
        />
      )}
    </Pressable>
  );
}

interface EmptyContainerProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function EmptyContainer({ children, style }: EmptyContainerProps) {
  return <View style={[styles.emptyContainer, style]}>{children}</View>;
}

interface MinimalFlatLineArtProps {
  width?: number;
  height?: number;
  showClockBadge?: boolean;
}

export function MinimalFlatLineArt({
  width = 248,
  height = 216,
  showClockBadge = false,
}: MinimalFlatLineArtProps) {
  const w = width;
  const h = height;
  const strokeW = 2.6;
  const thinStrokeW = 1.8;

  const leftX = w * 0.17;
  const leftY = h * 0.34;
  const leftW = w * 0.24;
  const leftH = h * 0.48;

  const midX = w * 0.37;
  const midY = h * 0.22;
  const midW = w * 0.3;
  const midH = h * 0.6;

  const rightX = w * 0.65;
  const rightY = h * 0.4;
  const rightW = w * 0.19;
  const rightH = h * 0.42;

  const doorW = midW * 0.34;
  const doorH = midH * 0.28;
  const doorX = midX + (midW - doorW) / 2;
  const doorY = midY + midH - doorH;

  const roofPath = `M ${midX - w * 0.04} ${midY + h * 0.02} L ${midX + midW * 0.5} ${
    h * 0.08
  } L ${midX + midW + w * 0.04} ${midY + h * 0.02} Z`;

  const windows = [
    { x: leftX + leftW * 0.28, y: leftY + leftH * 0.18, w: leftW * 0.42 },
    { x: leftX + leftW * 0.28, y: leftY + leftH * 0.48, w: leftW * 0.42 },
    { x: midX + midW * 0.2, y: midY + midH * 0.16, w: midW * 0.24 },
    { x: midX + midW * 0.56, y: midY + midH * 0.16, w: midW * 0.24 },
    { x: midX + midW * 0.2, y: midY + midH * 0.4, w: midW * 0.24 },
    { x: midX + midW * 0.56, y: midY + midH * 0.4, w: midW * 0.24 },
    { x: rightX + rightW * 0.26, y: rightY + rightH * 0.2, w: leftW * 0.42 },
    { x: rightX + rightW * 0.26, y: rightY + rightH * 0.52, w: leftW * 0.42 },
  ];

  const badgeCx = w * 0.78;
  const badgeCy = h * 0.24;
  const badgeR = w * 0.11;

  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Warm soft ground base oval */}
      <Ellipse
        cx={w * 0.5}
        cy={h * 0.85}
        rx={w * 0.42}
        ry={h * 0.07}
        fill={Colors.softSand}
      />

      {/* Left wing */}
      <Rect
        x={leftX}
        y={leftY}
        width={leftW}
        height={leftH}
        rx={6}
        fill={Colors.oliveSoft}
        stroke={Colors.deepEspresso}
        strokeWidth={strokeW}
      />

      {/* Center apartment tower */}
      <Rect
        x={midX}
        y={midY}
        width={midW}
        height={midH}
        rx={8}
        fill={Colors.lightPeachCream}
        stroke={Colors.deepEspresso}
        strokeWidth={strokeW}
      />

      {/* Slanted terracotta roof */}
      <Path
        d={roofPath}
        fill={Colors.warmTerracotta}
        stroke={Colors.deepEspresso}
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />

      {/* Right wing */}
      <Rect
        x={rightX}
        y={rightY}
        width={rightW}
        height={rightH}
        rx={6}
        fill={Colors.terracottaSoft}
        stroke={Colors.deepEspresso}
        strokeWidth={strokeW}
      />

      {/* Windows */}
      {windows.map((win, idx) => (
        <Rect
          key={idx}
          x={win.x}
          y={win.y}
          width={win.w}
          height={h * 0.085}
          rx={3}
          fill={idx % 3 === 0 ? Colors.paperCream : Colors.softSand}
          stroke={Colors.deepEspresso}
          strokeWidth={thinStrokeW}
        />
      ))}

      {/* Front arched doorway */}
      <Rect
        x={doorX}
        y={doorY}
        width={doorW}
        height={doorH}
        rx={doorW / 2}
        fill={Colors.oliveSage}
        stroke={Colors.deepEspresso}
        strokeWidth={thinStrokeW}
      />

      {/* Baseline stroke */}
      <Line
        x1={w * 0.1}
        y1={h * 0.82}
        x2={w * 0.9}
        y2={h * 0.82}
        stroke={Colors.deepEspresso}
        strokeWidth={strokeW}
        strokeLinecap="round"
      />

      {/* Optional clock badge for Waiting Approval */}
      {showClockBadge && (
        <>
          <Circle
            cx={badgeCx}
            cy={badgeCy}
            r={badgeR}
            fill={Colors.lightPeachCream}
            stroke={Colors.deepEspresso}
            strokeWidth={strokeW}
          />
          <Line
            x1={badgeCx}
            y1={badgeCy}
            x2={badgeCx}
            y2={badgeCy - badgeR * 0.52}
            stroke={Colors.warmTerracotta}
            strokeWidth={thinStrokeW}
            strokeLinecap="round"
          />
          <Line
            x1={badgeCx}
            y1={badgeCy}
            x2={badgeCx + badgeR * 0.42}
            y2={badgeCy + badgeR * 0.16}
            stroke={Colors.deepEspresso}
            strokeWidth={thinStrokeW}
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

interface FlatPoolBottomBarProps {
  activeTab: AppTab;
  pendingApprovalsCount: number;
  showQuickAdd?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onQuickAddClick: () => void;
}

export function FlatPoolBottomBar({
  activeTab,
  pendingApprovalsCount,
  showQuickAdd = true,
  onSelectTab,
  onQuickAddClick,
}: FlatPoolBottomBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <View style={[styles.bottomBarContainer, { paddingBottom: bottomPad }]}>
      <BottomNavItem
        label="Home"
        selectedIcon="home"
        unselectedIcon="home-outline"
        selected={activeTab === 'HOME'}
        badgeCount={0}
        onPress={() => onSelectTab('HOME')}
      />

      <BottomNavItem
        label="Members"
        selectedIcon="people"
        unselectedIcon="people-outline"
        selected={activeTab === 'MEMBERS'}
        badgeCount={0}
        onPress={() => onSelectTab('MEMBERS')}
      />

      {showQuickAdd && (
        <View style={styles.fabSlot}>
          <Pressable
            onPress={onQuickAddClick}
            accessibilityLabel="Add expense or contri"
            style={({ pressed }) => [
              styles.fabButton,
              pressed && { opacity: 0.9 },
            ]}
          >
            <Ionicons name="add" size={28} color={Colors.creamWhite} />
          </Pressable>
        </View>
      )}

      <BottomNavItem
        label="Approvals"
        selectedIcon="checkmark-circle"
        unselectedIcon="checkmark-circle-outline"
        selected={activeTab === 'APPROVALS'}
        badgeCount={pendingApprovalsCount}
        onPress={() => onSelectTab('APPROVALS')}
      />

      <BottomNavItem
        label="Profile"
        selectedIcon="person"
        unselectedIcon="person-outline"
        selected={activeTab === 'PROFILE'}
        badgeCount={0}
        onPress={() => onSelectTab('PROFILE')}
      />
    </View>
  );
}

interface BottomNavItemProps {
  label: string;
  selectedIcon: keyof typeof Ionicons.glyphMap;
  unselectedIcon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  badgeCount: number;
  onPress: () => void;
}

function BottomNavItem({
  label,
  selectedIcon,
  unselectedIcon,
  selected,
  badgeCount,
  onPress,
}: BottomNavItemProps) {
  return (
    <Pressable onPress={onPress} style={styles.bottomNavItem}>
      <View style={{ position: 'relative' }}>
        <View
          style={[
            styles.bottomNavPill,
            selected && {
              backgroundColor: Colors.terracottaSoft,
              borderWidth: Tokens.thinBorderWidth,
              borderColor: Colors.deepEspresso,
            },
          ]}
        >
          <Ionicons
            name={selected ? selectedIcon : unselectedIcon}
            size={22}
            color={selected ? Colors.deepEspresso : Colors.espressoMuted}
          />
        </View>
        {badgeCount > 0 && (
          <View style={styles.navBadge}>
            <Text style={styles.navBadgeText}>
              {badgeCount > 9 ? '9+' : String(badgeCount)}
            </Text>
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[
          Typography.labelSmall,
          {
            marginTop: 3,
            fontWeight: selected ? '700' : '500',
            color: selected ? Colors.deepEspresso : Colors.espressoMuted,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pillToggleContainer: {
    flexDirection: 'row',
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    padding: 3,
    gap: 2,
    alignItems: 'center',
  },
  pillToggleOption: {
    flex: 1,
    minHeight: 38,
    borderRadius: Tokens.pillRadius,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactMonthContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.softSand,
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    padding: 3,
    alignItems: 'center',
  },
  compactMonthItem: {
    minWidth: 46,
    minHeight: 34,
    borderRadius: Tokens.pillRadius,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillButton: {
    borderRadius: Tokens.pillRadius,
    borderWidth: Tokens.borderWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    color: Colors.deepEspresso,
    marginLeft: 4,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    borderRadius: Tokens.tileRadius,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    paddingVertical: 10,
    color: Colors.deepEspresso,
  },
  avatarCircle: {
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedBox: {
    width: '100%',
    minHeight: 76,
    borderRadius: Tokens.tileRadius,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    borderStyle: 'dashed',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dashedIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.lightPeachCream,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: Colors.lightPeachCream,
    borderTopWidth: Tokens.borderWidth,
    borderTopColor: Colors.deepEspresso,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  bottomNavItem: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  bottomNavPill: {
    borderRadius: Tokens.pillRadius,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadge: {
    position: 'absolute',
    right: -2,
    top: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.thinBorderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeText: {
    fontFamily: 'DMSans',
    fontSize: 10,
    fontWeight: '700',
    color: Colors.creamWhite,
  },
  fabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  fabButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.warmTerracotta,
    borderWidth: Tokens.borderWidth,
    borderColor: Colors.deepEspresso,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.deepEspresso,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 4,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: Colors.paperCream,
    paddingHorizontal: Tokens.spaceXl,
    paddingVertical: Tokens.spaceLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

