#!/usr/bin/env node
/* Generated from Figma. */

/**
 * Token build script — reads figma-var-collection.json and produces:
 * - CSS: design-tokens.css (`:root` + `[data-theme="dark"]` + `@theme inline`)
 * - Native: design-tokens.ts (typed token objects for ThemeProvider)
 * - UniWind: uniwind-theme.ts (Tailwind v4 theme for UniWind)
 *
 * Usage:
 *   node build-tokens.mjs                      # builds native (default for native-only)
 *   node build-tokens.mjs --targets=native      # native only
 *   node build-tokens.mjs --targets=web         # web only
 *   node build-tokens.mjs --targets=web,native  # both
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Parse CLI args
const args = process.argv.slice(2);
const targetsArg = args.find(a => a.startsWith('--targets='));
const targets = targetsArg
  ? targetsArg.replace('--targets=', '').split(',')
  : ['native']; // default for native-only project

const SOURCE_PATH = resolve(__dirname, 'source/figma-var-collection.json');
const CSS_OUTPUT = resolve(__dirname, 'build/css/design-tokens.css');
const NATIVE_OUTPUT = resolve(__dirname, 'build/native/design-tokens.ts');
const UNIWIND_OUTPUT = resolve(__dirname, 'build/native/uniwind-theme.ts');

function toKebab(str) {
  return str
    .replace(/\//g, '-')
    .replace(/[.\s]+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function toCamel(str) {
  return toKebab(str).replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}

function resolveValue(variable, mode, allVariables) {
  const modeValue = variable.valuesByMode?.[mode];
  if (!modeValue) return null;

  if (modeValue.type === 'VARIABLE_ALIAS' && modeValue.id) {
    const aliasTarget = allVariables.find(v => v.id === modeValue.id);
    if (aliasTarget) {
      return resolveValue(aliasTarget, mode, allVariables) ??
        resolveValue(aliasTarget, Object.keys(aliasTarget.valuesByMode || {})[0], allVariables);
    }
    return null;
  }

  if (typeof modeValue === 'object' && modeValue.r !== undefined) {
    const r = Math.round(modeValue.r * 255);
    const g = Math.round(modeValue.g * 255);
    const b = Math.round(modeValue.b * 255);
    const a = modeValue.a ?? 1;
    if (a < 1) {
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
    }
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  if (typeof modeValue === 'number') {
    return `${modeValue}px`;
  }

  if (typeof modeValue === 'string') {
    return modeValue;
  }

  return String(modeValue);
}

function buildTokens() {
  let rawData;
  try {
    rawData = JSON.parse(readFileSync(SOURCE_PATH, 'utf-8'));
  } catch (err) {
    console.error(`Error reading ${SOURCE_PATH}:`, err.message);
    process.exit(1);
  }

  const collections = rawData.data?.collections ?? rawData.collections ?? [];
  const allVariables = collections.flatMap(c => c.variables ?? []);

  // Group variables by collection
  const collectionMap = new Map();
  for (const collection of collections) {
    collectionMap.set(collection.name, {
      modes: collection.modes ?? [],
      variables: collection.variables ?? [],
    });
  }

  if (targets.includes('web')) {
    buildCSS(collectionMap, allVariables);
  }

  if (targets.includes('native')) {
    buildNative(collectionMap, allVariables);
    buildUniwind(collectionMap, allVariables);
  }

  console.log(`Tokens built for targets: ${targets.join(', ')}`);
}

function buildCSS(collectionMap, allVariables) {
  const lightVars = [];
  const darkVars = [];
  const themeVars = [];

  for (const [collectionName, { modes, variables }] of collectionMap) {
    const lightMode = modes.find(m => /light/i.test(m.name)) ?? modes[0];
    const darkMode = modes.find(m => /dark/i.test(m.name));

    lightVars.push(`\n  /* --- Collection: ${collectionName} --- */`);
    if (darkMode) {
      darkVars.push(`\n  /* --- Collection: ${collectionName} --- */`);
    }

    for (const variable of variables) {
      const cssName = `--${toKebab(collectionName)}-${toKebab(variable.name)}`;
      const lightValue = resolveValue(variable, lightMode?.modeId ?? lightMode?.id, allVariables);

      if (lightValue) {
        lightVars.push(`  ${cssName}: ${lightValue};`);

        // @theme inline mapping — cssName already has the collection prefix
        // e.g. --color-button-primary-bg, --sizes-spacing-4, --sizes-border-radius-rounded-lg
        const type = variable.resolvedType ?? variable.type;
        if (type === 'COLOR') {
          themeVars.push(`  ${cssName}: ${lightValue};`);
        } else if (variable.name.startsWith('spacing')) {
          themeVars.push(`  --spacing-${toKebab(variable.name)}: ${lightValue};`);
        } else if (variable.name.includes('radius') || variable.name.includes('rounded')) {
          themeVars.push(`  --radius-${toKebab(variable.name)}: ${lightValue};`);
        }

        if (darkMode) {
          const darkValue = resolveValue(variable, darkMode.modeId ?? darkMode.id, allVariables);
          if (darkValue && darkValue !== lightValue) {
            darkVars.push(`  ${cssName}: ${darkValue};`);
          }
        }
      }
    }
  }

  const css = [
    `/* Auto-generated from Figma. Do not hand-edit. Run 'npm run tokens:build' to regenerate. */`,
    '',
    ':root {',
    ...lightVars,
    '}',
    '',
    ...(darkVars.length > 1
      ? ['[data-theme="dark"] {', ...darkVars, '}', '']
      : []),
    '@theme inline {',
    ...themeVars,
    '}',
    '',
  ].join('\n');

  mkdirSync(dirname(CSS_OUTPUT), { recursive: true });
  writeFileSync(CSS_OUTPUT, css, 'utf-8');
  console.log(`  CSS tokens → ${CSS_OUTPUT}`);
}

function buildNative(collectionMap, allVariables) {
  const exports = {};

  for (const [collectionName, { modes, variables }] of collectionMap) {
    const lightMode = modes.find(m => /light/i.test(m.name)) ?? modes[0];
    const darkMode = modes.find(m => /dark/i.test(m.name));
    const exportName = toCamel(collectionName);
    const tokens = {};

    for (const variable of variables) {
      const key = toCamel(variable.name);
      const lightValue = resolveValue(variable, lightMode?.modeId ?? lightMode?.id, allVariables);

      if (lightValue) {
        if (darkMode) {
          const darkValue = resolveValue(variable, darkMode.modeId ?? darkMode.id, allVariables);
          if (darkValue && darkValue !== lightValue) {
            tokens[key] = { light: lightValue, dark: darkValue };
          } else {
            tokens[key] = lightValue;
          }
        } else {
          tokens[key] = lightValue;
        }
      }
    }

    exports[exportName] = tokens;
  }

  const lines = [
    '/* Auto-generated from Figma. Do not hand-edit. Run "npm run tokens:build" to regenerate. */',
    '',
  ];

  for (const [name, tokens] of Object.entries(exports)) {
    lines.push(`export const ${name} = ${JSON.stringify(tokens, null, 2)} as const;`);
    lines.push('');
  }

  mkdirSync(dirname(NATIVE_OUTPUT), { recursive: true });
  writeFileSync(NATIVE_OUTPUT, lines.join('\n'), 'utf-8');
  console.log(`  Native tokens → ${NATIVE_OUTPUT}`);
}

function buildUniwind(collectionMap, allVariables) {
  const themeExtend = {};

  for (const [collectionName, { modes, variables }] of collectionMap) {
    const lightMode = modes.find(m => /light/i.test(m.name)) ?? modes[0];

    for (const variable of variables) {
      const key = `${toKebab(collectionName)}-${toKebab(variable.name)}`;
      const value = resolveValue(variable, lightMode?.modeId ?? lightMode?.id, allVariables);
      const type = variable.resolvedType ?? variable.type;

      if (!value) continue;

      if (type === 'COLOR') {
        themeExtend[`colors.${key}`] = `var(--${key})`;
      } else if (variable.name.startsWith('spacing')) {
        themeExtend[`spacing.${key}`] = `var(--${key})`;
      } else if (variable.name.includes('radius') || variable.name.includes('rounded')) {
        themeExtend[`borderRadius.${key}`] = `var(--${key})`;
      }
    }
  }

  const lines = [
    '/* Auto-generated from Figma. Do not hand-edit. Run "npm run tokens:build" to regenerate. */',
    '',
    'export const uniwindTheme = {',
    '  extend: {',
  ];

  // Group by category
  const colors = {};
  const spacing = {};
  const borderRadius = {};

  for (const [key, value] of Object.entries(themeExtend)) {
    if (key.startsWith('colors.')) colors[key.replace('colors.', '')] = value;
    else if (key.startsWith('spacing.')) spacing[key.replace('spacing.', '')] = value;
    else if (key.startsWith('borderRadius.')) borderRadius[key.replace('borderRadius.', '')] = value;
  }

  if (Object.keys(colors).length) {
    lines.push('    colors: {');
    for (const [k, v] of Object.entries(colors)) {
      lines.push(`      '${k}': '${v}',`);
    }
    lines.push('    },');
  }

  if (Object.keys(spacing).length) {
    lines.push('    spacing: {');
    for (const [k, v] of Object.entries(spacing)) {
      lines.push(`      '${k}': '${v}',`);
    }
    lines.push('    },');
  }

  if (Object.keys(borderRadius).length) {
    lines.push('    borderRadius: {');
    for (const [k, v] of Object.entries(borderRadius)) {
      lines.push(`      '${k}': '${v}',`);
    }
    lines.push('    },');
  }

  lines.push('  },');
  lines.push('} as const;');
  lines.push('');

  mkdirSync(dirname(UNIWIND_OUTPUT), { recursive: true });
  writeFileSync(UNIWIND_OUTPUT, lines.join('\n'), 'utf-8');
  console.log(`  UniWind theme → ${UNIWIND_OUTPUT}`);
}

buildTokens();
