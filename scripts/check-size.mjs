import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUILD_DIR = resolve('.output/firefox-mv3');
const LIMITS = { js: 40 * 1024, css: 10 * 1024 };

const format = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const gzipOfText = (text) => gzipSync(text).length;
const gzipOfFile = (file) => gzipSync(readFileSync(file)).length;

function bundleCss(file) {
  const css = readFileSync(file, 'utf8');
  return css.replace(/@import\s+['"]([^'"]+)['"];?/g, (_, specifier) =>
    bundleCss(resolve(dirname(file), specifier)),
  );
}

const manifest = JSON.parse(readFileSync(resolve(BUILD_DIR, 'manifest.json'), 'utf8'));
const contentScript = manifest.content_scripts?.[0]?.js?.[0];
if (!contentScript) {
  console.error('No content script found in the built manifest.');
  process.exit(1);
}

const jsBytes = gzipOfFile(resolve(BUILD_DIR, contentScript));
const cssBytes = gzipOfText(bundleCss(resolve('src/styles/shadow.css')));

console.log(`content script JS (gzip): ${format(jsBytes)} / ${format(LIMITS.js)}`);
console.log(`shadow CSS (source, gzip): ${format(cssBytes)} / ${format(LIMITS.css)}`);

if (jsBytes > LIMITS.js || cssBytes > LIMITS.css) {
  console.error('Bundle size budget exceeded.');
  process.exit(1);
}
