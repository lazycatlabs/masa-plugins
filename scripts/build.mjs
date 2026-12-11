// Checks every plugin in plugins/ and writes what Masa and the gallery read: <out>/index.json and
// <out>/packages/<id>-<version>.json, published to GitHub Pages and served by masa.lazycatlabs.com/plugins.
// The checks are Masa's own (lib/plugin-rules.ts) and the gallery's review (lib/plugin-review.ts). `--check` writes nothing.
// PLUGINS_DIR, LEDGER and OUT override the folders, for the site's tests and for checking a pull request's files
// against main's ledger.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

import { LIMITS, galleryProblem } from '../lib/plugin-rules.ts';
import { reviewProblems } from '../lib/plugin-review.ts';

const check = process.argv.includes('--check');
const DIR = process.env.PLUGINS_DIR ?? 'plugins';
const OUT = process.env.OUT ?? 'dist';
/** Every id@version ever published and its SHA-256: a published package is never changed in place. */
const LEDGER = process.env.LEDGER ?? `${DIR}/published.json`;
const index = { schemaVersion: 1, plugins: [], revoked: JSON.parse(readFileSync(`${DIR}/revoked.json`, 'utf8')) };
const published = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : {};
const before = JSON.stringify(published);
const packages = [];
const problems = [];
const files = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'revoked.json' && f !== 'published.json').sort();
for (const file of files) {
  let source;
  try { source = JSON.parse(readFileSync(`${DIR}/${file}`, 'utf8')); } catch (e) { problems.push(`${file}: not valid JSON (${e.message})`); continue; }
  const wrong = galleryProblem(source) ?? (reviewProblems(source.package).join(' ') || (source.package.id.endsWith(`.${file.replace('.json', '')}`) ? undefined : 'the file is named after the last part of its id'));
  if (wrong) { problems.push(`${file}: ${wrong}`); continue; }
  const { package: p, ...gallery } = source;
  const data = JSON.stringify(p);
  if (Buffer.byteLength(data) > LIMITS.bytes) { problems.push(`${file}: over ${LIMITS.bytes / 1_048_576} MB`); continue; }
  const sha256 = createHash('sha256').update(data).digest('hex');
  const key = `${p.id}@${p.version}`;
  if (published[key] && published[key] !== sha256) { problems.push(`${file}: version ${p.version} was published with other contents; raise version and updatedAt`); continue; }
  if (index.revoked.includes(p.id)) { problems.push(`${file}: ${p.id} is in revoked.json`); continue; }
  published[key] = sha256;
  packages.push([`${p.id}-${p.version}.json`, data]);
  index.plugins.push({
    id: p.id, version: p.version, name: p.name, summary: p.summary, author: p.author, ...gallery,
    sha256, size: Buffer.byteLength(data),
    counts: { quotes: p.quotes?.length ?? 0, sites: p.blockedSites?.length ?? 0, days: p.days?.length ?? 0, templates: p.templates?.length ?? 0, views: p.widget?.slots.length ?? 0 }
  });
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
if (!check) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(`${OUT}/packages`, { recursive: true });
  for (const [name, data] of packages) writeFileSync(`${OUT}/packages/${name}`, data);
  writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
  if (JSON.stringify(published) !== before) writeFileSync(LEDGER, `${JSON.stringify(published, null, 2)}\n`);
}
console.log(`${packages.length} plugins are fine`);
