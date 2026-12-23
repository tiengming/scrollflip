import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const sizes = [16, 32, 48, 96, 128];
const source = resolve('public/icon/source/scrollflip.svg');

for (const size of sizes) {
  const output = resolve(`public/icon/${size}.png`);
  await mkdir(dirname(output), { recursive: true });
  await sharp(source).resize(size, size).png().toFile(output);
  console.log(`icon ${size}px -> ${output}`);
}
