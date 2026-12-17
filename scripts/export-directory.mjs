// Writes directory.json: the directory of this version (operators with their fleets, FBO), published
// with each release so the app can update its directory from Réglages without a reinstall.
// Usage: node scripts/export-directory.mjs <output file>
import { writeFileSync, readFileSync } from 'node:fs';
import { exportDirectory } from '../src/lib/directory-update.js';
import { DIRECTORY_VERSION } from '../src/lib/directory.js';

const out = process.argv[2] || 'directory.json';
const { version: appVersion } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const file = exportDirectory({ version: DIRECTORY_VERSION, appVersion });
writeFileSync(out, JSON.stringify(file));
console.log(`${out} : ${file.operators.length} opérateurs, ${file.fbos.length} FBO (${appVersion})`);
