/* Auto-generated from Figma. Do not hand-edit. */

import { Platform, type ViewStyle } from 'react-native';

type ShadowStyle = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'
>;

function shadow(
  color: string,
  offsetX: number,
  offsetY: number,
  radius: number,
  opacity: number,
  elevation: number,
): ShadowStyle {
  return Platform.select({
    ios: {
      shadowColor: color,
      shadowOffset: { width: offsetX, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: radius,
    },
    android: { elevation },
    default: {
      shadowColor: color,
      shadowOffset: { width: offsetX, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: radius,
      elevation,
    },
  })!;
}

/**
 * Native shadow presets extracted from Figma effect styles.
 *
 * Usage:
 *   <View style={shadows.md} />
 *
 * For multi-layer shadows (Figma stacks multiple DROP_SHADOWs),
 * the dominant layer is used since RN only supports one shadow per view.
 */
export const shadows = {
  /* Figma: "Box Shadow/shadow-sm" — 0 1px 2px rgba(16,24,40,0.05) */
  sm: shadow('#101828', 0, 1, 2, 0.05, 1),

  /* Figma: "Box Shadow/shadow" — 0 1px 3px rgba(16,24,40,0.1) */
  default: shadow('#101828', 0, 1, 3, 0.1, 2),

  /* Figma: "Box Shadow/shadow-md" — 0 4px 6px rgba(16,24,40,0.1) */
  md: shadow('#101828', 0, 4, 6, 0.1, 3),

  /* Figma: "Box Shadow/shadow-lg" — 0 10px 15px rgba(16,24,40,0.1) */
  lg: shadow('#101828', 0, 10, 15, 0.1, 6),

  /* Figma: "Box Shadow/shadow-xl" — 0 20px 25px rgba(16,24,40,0.1) */
  xl: shadow('#101828', 0, 20, 25, 0.1, 10),

  /* Figma: "Box Shadow/shadow-2xl" — 0 25px 50px rgba(16,24,40,0.25) */
  '2xl': shadow('#101828', 0, 25, 50, 0.25, 16),

  /* Figma: "Box Shadow/shadow-inner" — inset (use negative offset for RN approximation) */
  inner: shadow('#101828', 0, 2, 4, 0.25, 0),

  /* Figma: "Box Shadow/Mobile - Modality Shadow" — upward sheet shadow */
  mobileModality: shadow('#000000', 0, -8, 55, 0.044, 24),

  /* Figma: "LED Shadow" — blue glow */
  led: shadow('#2563EB', 0, 0, 4, 1, 4),
} as const;

export type ShadowName = keyof typeof shadows;
