import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const distDir = resolve(root, 'dist');
mkdirSync(distDir, { recursive: true });

const source = resolve(root, 'src/styles/index.css');
const target = resolve(distDir, 'style.css');
const notice = '/* Includes styles derived from Quill 1.3.7 (BSD-3-Clause). See THIRD_PARTY_LICENSES.md. */\n';
writeFileSync(target, notice + readFileSync(source, 'utf8'));
