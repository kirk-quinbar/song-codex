/**
 * Records a new SongCodex release version entry in src/data/versions.json
 * and keeps package.json's "version" field synchronized.
 *
 * Usage:
 *   npm run version:record -- "Your GitHub commit message"
 *   npm run version:record -- --minor "Add new feature"
 *   npm run version:record -- --major "Breaking release"
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const versionsPath = path.join(rootDir, 'src', 'data', 'versions.json');
const packageJsonPath = path.join(rootDir, 'package.json');

const args = process.argv.slice(2);
let bumpKind = 'patch';
let explicitVersion = '';
const messageParts = [];

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--minor') {
    bumpKind = 'minor';
  } else if (arg === '--major') {
    bumpKind = 'major';
  } else if (arg === '--patch') {
    bumpKind = 'patch';
  } else if (arg === '--version' && args[i + 1]) {
    explicitVersion = args[i + 1];
    i += 1;
  } else {
    messageParts.push(arg);
  }
}

const message = messageParts.join(' ').trim();
if (!message) {
  console.error('Error: Please provide the commit message for this version.');
  process.exit(1);
}

function incrementSemver(version, kind) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) {
    throw new Error(`Invalid semantic version "${version}". Expected x.x.x format.`);
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);

  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

const manifest = JSON.parse(fs.readFileSync(versionsPath, 'utf8'));
const nextVersion = explicitVersion || incrementSemver(manifest.currentVersion || '1.0.0', bumpKind);

if (!/^\d+\.\d+\.\d+$/.test(nextVersion)) {
  console.error(`Error: Version "${nextVersion}" must use x.x.x format.`);
  process.exit(1);
}

const entry = {
  version: nextVersion,
  message,
  releasedAt: new Date().toISOString(),
};

manifest.currentVersion = nextVersion;
manifest.versions = [entry, ...(Array.isArray(manifest.versions) ? manifest.versions : [])];

fs.writeFileSync(versionsPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

if (fs.existsSync(packageJsonPath)) {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  pkg.version = nextVersion;
  fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
}

console.log(`Recorded Version ${nextVersion}: "${message}"`);
