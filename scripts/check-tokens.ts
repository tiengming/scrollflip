import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface TokenViolation {
  file: string;
  line: number;
  message: string;
}

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/;
const RAW_PX = /(?<![\w.-])(\d*\.?\d+)px\b/g;
const RAW_TIME = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g;

const MESSAGES = {
  color: 'raw color literal; use a --sf-* token',
  px: 'raw px value; use a --sf-* token',
  time: 'raw time value; use a --sf-* token',
} as const;

export function isTokenDefinitionFile(filePath: string): boolean {
  const normalized = filePath.replaceAll('\\', '/');
  return /(^|\/)(tokens|themes)\//.test(normalized);
}

export function findTokenViolations(css: string, filePath: string): TokenViolation[] {
  if (isTokenDefinitionFile(filePath)) return [];

  const violations: TokenViolation[] = [];
  const push = (line: number, message: string) =>
    violations.push({ file: filePath, line, message });

  css.split('\n').forEach((sourceLine, index) => {
    const line = sourceLine.replace(/\/\*.*?\*\//g, '');
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('*') || trimmed.startsWith('//')) return;

    if (COLOR_LITERAL.test(line)) push(index + 1, MESSAGES.color);

    for (const match of line.matchAll(RAW_PX)) {
      if (match[1] !== '0' && match[1] !== '1') push(index + 1, MESSAGES.px);
    }

    for (const match of line.matchAll(RAW_TIME)) {
      if (match[1] !== '0') push(index + 1, MESSAGES.time);
    }
  });

  return violations;
}

function cssFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

function main(): void {
  const root = process.cwd();
  const styleRoot = join(root, 'src/styles');
  const violations = cssFiles(styleRoot).flatMap((file) => {
    const filePath = relative(root, file).replaceAll('\\', '/');
    return findTokenViolations(readFileSync(file, 'utf8'), filePath);
  });

  if (violations.length === 0) {
    console.log('Token check passed.');
    return;
  }

  for (const violation of violations) {
    console.error(`${violation.file}:${violation.line}: ${violation.message}`);
  }
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
