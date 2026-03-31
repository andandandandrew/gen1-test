/* Generated from Figma. */
import React, { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react';
import { color, sizes, typography } from '../build/native/design-tokens';

type ThemeMode = 'light' | 'dark';

type ColorToken = { light: string; dark: string } | string;
type ResolvedColors = Record<string, string>;

function resolveColors(
  rawColors: Record<string, ColorToken>,
  mode: ThemeMode,
): ResolvedColors {
  const resolved: ResolvedColors = {};
  for (const [key, value] of Object.entries(rawColors)) {
    if (typeof value === 'string') {
      resolved[key] = value;
    } else {
      resolved[key] = value[mode];
    }
  }
  return resolved;
}

function parsePx(value: string): number {
  return parseFloat(value.replace('px', ''));
}

type SizesResolved = Record<string, number>;

function resolveSizes(raw: Record<string, string>): SizesResolved {
  const resolved: SizesResolved = {};
  for (const [key, value] of Object.entries(raw)) {
    resolved[key] = parsePx(value);
  }
  return resolved;
}

type TypographyResolved = Record<string, string | number>;

function resolveTypography(raw: Record<string, string>): TypographyResolved {
  const resolved: TypographyResolved = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.includes('font-family') || key.includes('font-weight')) {
      resolved[key] = value.endsWith('px') ? value.replace('px', '') : value;
    } else {
      resolved[key] = parsePx(value);
    }
  }
  return resolved;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  colors: ResolvedColors;
  sizes: SizesResolved;
  typography: TypographyResolved;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  initialTheme?: ThemeMode;
  children: ReactNode;
}

export function ThemeProvider({ initialTheme = 'light', children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    setTheme,
    colors: resolveColors(color as unknown as Record<string, ColorToken>, theme),
    sizes: resolveSizes(sizes as unknown as Record<string, string>),
    typography: resolveTypography(typography as unknown as Record<string, string>),
  }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

export default ThemeProvider;
