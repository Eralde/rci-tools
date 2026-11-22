import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {basename, join, resolve, sep} from 'node:path';
import {
  type SnapshotChange,
  type SnapshotTree,
  checkExpected,
  diffSnapshots,
} from '../src/__characterization__/snapshot-diff';

const SNAPSHOTS_DIR = join(process.cwd(), 'src/__characterization__/__snapshots__');
const SNAPSHOTS_PREFIX = 'src/__characterization__/__snapshots__/';

interface CliOptions {
  base: {kind: 'git'; ref: string} | {kind: 'directory'; path: string};
  expect?: string;
}

function parseArgs(args: string[]): CliOptions {
  let base: string | undefined;
  let baseDir: string | undefined;
  let expectationPath: string | undefined;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === '--base') {
      base = args[index + 1];
      index += 1;
    } else if (arg === '--base-dir') {
      baseDir = args[index + 1];
      index += 1;
    } else if (arg === '--expect') {
      expectationPath = args[index + 1];
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if ((base === undefined) === (baseDir === undefined)) {
    throw new Error(
      'Usage: npx tsx scripts/snapshot-diff.ts (--base <git-ref> | --base-dir <dir>) [--expect <file>]',
    );
  }

  return {
    base: base === undefined ? {kind: 'directory', path: baseDir ?? ''} : {kind: 'git', ref: base},
    ...(expectationPath === undefined ? {} : {expect: expectationPath}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function addSnapshot(tree: SnapshotTree, path: string, contents: string): void {
  const snapshot = JSON.parse(contents) as unknown;

  if (!isRecord(snapshot)) {
    throw new Error(`Snapshot must be a JSON object: ${path}`);
  }

  const segments = path.split(sep);
  const classFile = segments.pop();
  const scenario = segments.pop();

  if (!classFile || !scenario || !classFile.endsWith('.json')) {
    throw new Error(`Unexpected snapshot path: ${path}`);
  }

  const className = basename(classFile, '.json');
  const classes = tree[scenario] ?? (tree[scenario] = {});
  const entities = classes[className] ?? (classes[className] = {});

  for (const [entity, probes] of Object.entries(snapshot)) {
    if (!isRecord(probes)) {
      throw new Error(`Snapshot probe group must be a JSON object: ${path} (${entity})`);
    }

    entities[entity] = probes;
  }
}

function workingSnapshotPaths(directory: string, parent = ''): string[] {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const relativePath = parent ? join(parent, entry.name) : entry.name;
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      return workingSnapshotPaths(fullPath, relativePath);
    }

    return entry.isFile() && entry.name.endsWith('.json') ? [relativePath] : [];
  });
}

function readBaseSnapshotPaths(ref: string): string[] {
  const output = execFileSync('git', [
    'ls-tree',
    '-r',
    '--name-only',
    ref,
    '--',
    'src/__characterization__/__snapshots__',
  ], {encoding: 'utf8'});

  return output.split(/\r?\n/).filter(Boolean);
}

function readGitSnapshots(ref: string): SnapshotTree {
  const basePaths = readBaseSnapshotPaths(ref);

  if (basePaths.length === 0) {
    throw new Error(`No snapshot files found for base ref "${ref}"`);
  }

  const base: SnapshotTree = {};

  for (const path of basePaths) {
    const contents = execFileSync('git', ['show', `${ref}:./${path}`], {encoding: 'utf8'});

    addSnapshot(base, path.slice(SNAPSHOTS_PREFIX.length), contents);
  }

  return base;
}

function readDirectorySnapshots(directory: string): SnapshotTree {
  const snapshotsDirectory = resolve(directory, '__snapshots__');
  const paths = workingSnapshotPaths(snapshotsDirectory);

  if (paths.length === 0) {
    throw new Error(`No snapshot files found in base directory "${directory}"`);
  }

  const base: SnapshotTree = {};

  for (const path of paths) {
    addSnapshot(base, path, readFileSync(join(snapshotsDirectory, path), 'utf8'));
  }

  return base;
}

function readCurrentSnapshots(): SnapshotTree {
  const current: SnapshotTree = {};

  for (const path of workingSnapshotPaths(SNAPSHOTS_DIR)) {
    addSnapshot(current, path, readFileSync(join(SNAPSHOTS_DIR, path), 'utf8'));
  }

  return current;
}

function formatValue(value: unknown): string {
  const result = JSON.stringify(value);

  return result === undefined ? String(value) : result;
}

function formatChange(change: SnapshotChange): string {
  const path = change.path.join(' :: ');

  if (change.op === '+') {
    return `+ ${path} => ${formatValue(change.after)}`;
  }

  if (change.op === '-') {
    return `- ${path} <= ${formatValue(change.before)}`;
  }

  return `~ ${path}: ${formatValue(change.before)} -> ${formatValue(change.after)}`;
}

function main(): void {
  try {
    const options = parseArgs(process.argv.slice(2));
    const base = options.base.kind === 'git'
      ? readGitSnapshots(options.base.ref)
      : readDirectorySnapshots(options.base.path);
    const current = readCurrentSnapshots();
    const changes = diffSnapshots(base, current);

    if (options.expect) {
      const expectationPath = join(process.cwd(), options.expect);
      const errors = checkExpected(changes, readFileSync(expectationPath, 'utf8'));

      if (errors.length > 0) {
        errors.forEach((error) => console.error(error));
        process.exitCode = 1;
      }

      return;
    }

    changes.forEach((change) => console.log(formatChange(change)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}

main();
