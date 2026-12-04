import { TextStyle } from 'react-native';

// Exact Warm Paper Editorial Palette & Design Tokens (FlatPool)
// Ported 1:1 from Color.kt, Type.kt, and Theme.kt

export const Colors = {
  paperCream: '#FBF2D5',      // Primary Background
  softSand: '#F4DEC0',        // Secondary Surface / Sand Card
  lightPeachCream: '#FFF9E8', // Elevated Card Surface
  warmTerracotta: '#D98245',  // Primary Accent (Active tabs, CTAs, highlights)
  oliveSage: '#9E9B63',       // Secondary Accent (Tags, badges, positive states)
  deepEspresso: '#4A3525',    // Text, Icons & 1.5px Borders (never pure black)

  // Harmonious Derived Editorial Tones
  espressoMuted: '#7B604C',   // Secondary copy, timestamps, subtle labels
  warmSandDeep: '#E9C99E',    // Subtle divider / hill backdrop depth
  terracottaSoft: '#F4D5B8',  // Soft terracotta badge/pill fill
  oliveSoft: '#E3E1C4',       // Soft olive sage badge/balance fill
  rustAccent: '#B8523A',      // Warm organic rust for rejection actions
  rustSoft: '#F9DDD4',        // Soft blush-rust background for rejection notes
  creamWhite: '#FFFCF3',      // Light text on dark/terracotta fills
} as const;

export const Tokens = {
  borderWidth: 1.5,
  thinBorderWidth: 1.2,
  cardRadius: 16,
  tileRadius: 14,
  pillRadius: 999,

  spaceXs: 4,
  spaceSm: 8,
  spaceMd: 12,
  spaceLg: 16,
  spaceXl: 20,
  spaceXxl: 24,
} as const;

export const FontFamilies = {
  display: 'Nunito',
  body: 'DMSans',
} as const;

export const Typography: Record<string, TextStyle> = {
  displaySmall: {
    fontFamily: FontFamilies.display,
    fontWeight: '700',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
    color: Colors.deepEspresso,
  },
  headlineMedium: {
    fontFamily: FontFamilies.display,
    fontWeight: '700',
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.25,
    color: Colors.deepEspresso,
  },
  headlineSmall: {
    fontFamily: FontFamilies.display,
    fontWeight: '700',
    fontSize: 20,
    lineHeight: 26,
    color: Colors.deepEspresso,
  },
  titleLarge: {
    fontFamily: FontFamilies.display,
    fontWeight: '700',
    fontSize: 18,
    lineHeight: 24,
    color: Colors.deepEspresso,
  },
  titleMedium: {
    fontFamily: FontFamilies.display,
    fontWeight: '600',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.deepEspresso,
  },
  titleSmall: {
    fontFamily: FontFamilies.body,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.deepEspresso,
  },
  bodyLarge: {
    fontFamily: FontFamilies.body,
    fontWeight: '400',
    fontSize: 15,
    lineHeight: 22,
    color: Colors.deepEspresso,
  },
  bodyMedium: {
    fontFamily: FontFamilies.body,
    fontWeight: '400',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.deepEspresso,
  },
  bodySmall: {
    fontFamily: FontFamilies.body,
    fontWeight: '400',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.espressoMuted,
  },
  labelLarge: {
    fontFamily: FontFamilies.body,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
    color: Colors.deepEspresso,
  },
  labelMedium: {
    fontFamily: FontFamilies.body,
    fontWeight: '600',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
    color: Colors.deepEspresso,
  },
  labelSmall: {
    fontFamily: FontFamilies.body,
    fontWeight: '500',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.3,
    color: Colors.espressoMuted,
  },
};

export const Theme = {
  colors: Colors,
  tokens: Tokens,
  fonts: FontFamilies,
  typography: Typography,
} as const;

export default Theme;
