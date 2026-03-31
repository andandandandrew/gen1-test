#!/usr/bin/env node
/**
 * Patches UniWind's metro transformer to restrict the Tailwind scanner
 * to src/ and app/ directories only, preventing junk candidates from
 * .claude/, docs, etc. from generating invalid CSS selectors.
 *
 * UniWind bug: scanner uses "**\/*" (entire project) which picks up
 * text like "var(--...)" and "1.5" from markdown files, producing
 * CSS selectors with escaped dots that UniWind's own parser can't handle.
 */
const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '../node_modules/uniwind/dist/metro/metro-transformer.cjs');

if (!fs.existsSync(file)) {
  console.log('patch-uniwind: skipped (uniwind not installed)');
  process.exit(0);
}

let content = fs.readFileSync(file, 'utf-8');
const original = 'pattern: "**/*"';
const patched = 'pattern: "{src,app}/**/*.{ts,tsx,js,jsx}"';

if (content.includes(patched)) {
  console.log('patch-uniwind: already patched');
  process.exit(0);
}

// Reset previous patch if present
const previousPatch = 'pattern: "{src,app}/**/*"';
if (content.includes(previousPatch)) {
  content = content.replace(previousPatch, original);
}

if (!content.includes(original)) {
  console.warn('patch-uniwind: could not find pattern to patch — UniWind version may have changed');
  process.exit(0);
}

content = content.replace(original, patched);
fs.writeFileSync(file, content, 'utf-8');
console.log('patch-uniwind: patched scanner pattern to "{src,app}/**/*.{ts,tsx,js,jsx}"');
