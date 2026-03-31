/* Auto-generated from Figma. Do not hand-edit. */

/**
 * Font families detected in Figma:
 *   - Saans (body, heading, display, label, list) — commercial font
 *   - Fira Code (mono) — Google Fonts
 *   - Inter (caption) — Google Fonts
 *
 * Usage with expo-font:
 *
 *   import { useFonts } from 'expo-font';
 *   import { fontAssets } from '@ds/styles/fonts/fonts';
 *
 *   const [fontsLoaded] = useFonts(fontAssets);
 *
 * Place font files in this directory's `files/` folder.
 * File names must match the keys below (without extension).
 */

export const fontFamilies = {
  body: 'Saans',
  heading: 'Saans',
  display: 'Saans',
  mono: 'FiraCode',
  caption: 'Inter',
} as const;

/**
 * Font asset map for expo-font's useFonts hook.
 *
 * Uncomment and update paths once font files are added to `files/`.
 * For Google Fonts (Fira Code, Inter), you can use @expo-google-fonts instead:
 *
 *   npx expo install @expo-google-fonts/fira-code @expo-google-fonts/inter
 *
 * Then import the specific weights:
 *   import { FiraCode_500Medium } from '@expo-google-fonts/fira-code';
 *   import { Inter_600SemiBold } from '@expo-google-fonts/inter';
 */
export const fontAssets = {
  // Saans — commercial font, place .ttf/.otf files in ./files/
  // 'Saans-Regular': require('./files/Saans-Regular.ttf'),
  // 'Saans-Medium': require('./files/Saans-Medium.ttf'),
  // 'Saans-SemiBold': require('./files/Saans-SemiBold.ttf'),
  // 'Saans-Bold': require('./files/Saans-Bold.ttf'),

  // Fira Code — alternatively use @expo-google-fonts/fira-code
  // 'FiraCode-Medium': require('./files/FiraCode-Medium.ttf'),

  // Inter — alternatively use @expo-google-fonts/inter
  // 'Inter-SemiBold': require('./files/Inter-SemiBold.ttf'),
} as const;

export type FontFamily = (typeof fontFamilies)[keyof typeof fontFamilies];
