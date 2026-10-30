// Packs each package as pnpm would publish it, optionally renames the scope,
// and publishes the result. Run `pnpm build:packages` first.
//
//   node scripts/publish-staged.mjs [--scope @thekatze --prefix linguella-]
//     [--version 0.1.0-test.0] [--tag test] [--dry-run]
//
// With `--scope`, `@linguella/core` becomes `<scope>/<prefix>core` in every
// manifest, dist file and next14 config file. That lets a test release go to
// another account without renaming anything in the repo.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    scope: { type: 'string' },
    prefix: { type: 'string', default: '' },
    version: { type: 'string' },
    tag: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});

/** In dependency order, so each publish finds its dependencies. */
const PACKAGES = ['core', 'overlay', 'react', 'next14', 'vite'];
/** @type {string | undefined} */
const scope = args.scope;
/** @type {string} */
const prefix = args.prefix ?? '';
/** @type {string | undefined} */
const version = args.version;
/** @type {string | undefined} */
const tag = args.tag;
const dryRun = args['dry-run'] === true;

const root = path.resolve(import.meta.dirname, '..');
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'linguella-publish-'));
const ours = new RegExp(`@linguella/(${PACKAGES.join('|')})\\b`, 'gu');
/** @param {string} text */
const rename = (text) =>
  scope === undefined ? text : text.replaceAll(ours, `${scope}/${prefix}$1`);
const internal = new Set(PACKAGES.map((name) => rename(`@linguella/${name}`)));

/** @param {string} cmd @param {string[]} cmdArgs @param {string} cwd */
const run = (cmd, cmdArgs, cwd) =>
  execFileSync(cmd, cmdArgs, { cwd, stdio: 'inherit' });

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() === true ? walk(file) : [file];
  });

/**
 * Pins our own packages to `to`, leaving the rest alone.
 * @param {Record<string, string> | undefined} deps
 * @param {string} to
 */
const pin = (deps, to) =>
  deps === undefined
    ? undefined
    : Object.fromEntries(
        Object.entries(deps).map(([dep, range]) => [
          dep,
          internal.has(dep) ? to : range,
        ]),
      );

for (const name of PACKAGES) {
  const out = path.join(stage, name);
  fs.mkdirSync(out);
  // pnpm applies `publishConfig` and replaces `workspace:*` with versions.
  execFileSync('pnpm', ['pack', '--pack-destination', out], {
    cwd: path.join(root, 'packages', name),
    stdio: 'ignore',
  });
  const tarball = fs.readdirSync(out).find((file) => file.endsWith('.tgz'));
  if (tarball === undefined) throw new Error(`pnpm pack made nothing: ${name}`);
  run('tar', ['xzf', tarball], out);
  const dir = path.join(out, 'package');

  for (const file of walk(dir)) {
    if (!/\.(?:js|d\.ts|cjs|d\.cts)$/u.test(file)) continue;
    fs.writeFileSync(file, rename(fs.readFileSync(file, 'utf8')));
  }

  const manifestFile = path.join(dir, 'package.json');
  /** @type {{ name: string, version: string, dependencies?: Record<string, string>, peerDependencies?: Record<string, string>, devDependencies?: unknown, scripts?: unknown }} */
  const manifest = JSON.parse(rename(fs.readFileSync(manifestFile, 'utf8')));
  if (version !== undefined) {
    manifest.version = version;
    manifest.dependencies = pin(manifest.dependencies, version);
    manifest.peerDependencies = pin(manifest.peerDependencies, version);
  }
  delete manifest.devDependencies;
  delete manifest.scripts;
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);

  run('pnpm', ['exec', 'publint', '--strict', dir], root);
  console.log(`\n${manifest.name}@${manifest.version}`);
  run(
    'npm',
    [
      'publish',
      '--access',
      'public',
      ...(tag === undefined ? [] : ['--tag', tag]),
      ...(dryRun ? ['--dry-run'] : []),
    ],
    dir,
  );
}

console.log(`\nStaged in ${stage}`);
