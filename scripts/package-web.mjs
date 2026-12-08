// Builds the web version for a PHP host (Hostinger): dist-web/ (to upload) and
// release-web/OneSkyCRM-Web-<version>.zip (same files, ready to extract in public_html).
import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const out = join(root, 'dist-web');
if (!existsSync(join(out, 'index.html'))) throw new Error('Lancez « vite build --mode web --outDir dist-web » avant.');

cpSync(join(root, 'web', 'api.php'), join(out, 'api.php'));
cpSync(join(root, 'web', '.htaccess'), join(out, '.htaccess'));
cpSync(join(root, 'web', 'LISEZMOI.txt'), join(out, 'LISEZMOI.txt'));
writeFileSync(join(out, 'version.txt'), `One Sky CRM ${version} (version web)\n`);

const zipDir = join(root, 'release-web');
mkdirSync(zipDir, { recursive: true });
const zip = join(zipDir, `OneSkyCRM-Web-${version}.zip`);
rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-X', '-q', zip, '.'], { cwd: out, stdio: 'inherit' });
console.log('Paquet web prêt :', zip);
