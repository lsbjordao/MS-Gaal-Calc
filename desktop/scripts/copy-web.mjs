// Copies the web app (the same files GitHub Pages serves) into desktop/web.
import {cpSync, rmSync, mkdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const desktop = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(desktop, '..');
const target = join(desktop, 'web');
const entries = ['index.html', 'privacy.html', 'style.css', 'dark.css', 'manifest.webmanifest', 'src', 'assets'];

rmSync(target, {recursive: true, force: true});
mkdirSync(target, {recursive: true});
for (const entry of entries) cpSync(join(root, entry), join(target, entry), {recursive: true});
// Store screenshots are only for the web manifest; they don't belong in the package.
rmSync(join(target, 'assets', 'screenshots'), {recursive: true, force: true});
console.log(`Copied web app into ${target}`);
