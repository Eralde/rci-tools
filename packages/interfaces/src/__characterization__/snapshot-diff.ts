import {isDeepStrictEqual} from 'node:util';

export type SnapshotTree = Record<string, Record<string, Record<string, Record<string, unknown>>>>;

export interface SnapshotChange {
  op: '+' | '-' | '~';
  path: [scenario: string, className: string, entity: string, probeId: string];
  before?: unknown;
  after?: unknown;
}

interface Expectation {
  line: number;
  source: string;
  op: '+' | '-' | '~';
  path: string[];
  expectedValue?: unknown;
  hasExpectedValue: boolean;
}

interface RenameExpectation {
  line: number;
  source: string;
  from: string[];
  to: string[];
}

function flatten(tree: SnapshotTree): Map<string, SnapshotChange> {
  const flattened = new Map<string, SnapshotChange>();

  for (const [scenario, classes] of Object.entries(tree)) {
    for (const [className, entities] of Object.entries(classes)) {
      for (const [entity, probes] of Object.entries(entities)) {
        for (const [probeId, value] of Object.entries(probes)) {
          const path: SnapshotChange['path'] = [scenario, className, entity, probeId];

          flattened.set(JSON.stringify(path), {op: '+', path, after: value});
        }
      }
    }
  }

  return flattened;
}

function sortedKeys<T>(values: Iterable<T>, toKey: (value: T) => string): T[] {
  return [...values].sort((left, right) => {
    const a = toKey(left);
    const b = toKey(right);

    return a < b ? -1 : a > b ? 1 : 0;
  });
}

export function diffSnapshots(base: SnapshotTree, next: SnapshotTree): SnapshotChange[] {
  const before = flatten(base);
  const after = flatten(next);
  const keys = sortedKeys(new Set([...before.keys(), ...after.keys()]), (key) => key);

  return keys.flatMap<SnapshotChange>((key) => {
    const oldValue = before.get(key);
    const newValue = after.get(key);

    if (!oldValue && newValue) {
      return [{...newValue, op: '+' as const}];
    }

    if (oldValue && !newValue) {
      return [{op: '-', path: oldValue.path, before: oldValue.after}];
    }

    if (oldValue && newValue && !isDeepStrictEqual(oldValue.after, newValue.after)) {
      return [{op: '~', path: oldValue.path, before: oldValue.after, after: newValue.after}];
    }

    return [];
  });
}

export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort()
        .map((key) => [
          key,
          sortKeysDeep((value as Record<string, unknown>)[key]),
        ]),
    );
  }

  return value;
}

function splitPath(source: string): string[] {
  return source.split('::').map((part) => part.trim());
}

function wildcardRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[|\\{}()[\]^$+?.]/g, '\\$&').replaceAll('*', '.*');

  return new RegExp(`^${escaped}$`);
}

function pathMatches(pattern: string[], path: SnapshotChange['path']): boolean {
  return pattern.length === path.length && pattern.every((segment, index) => {
    const pathSegment = path[index];

    return pathSegment !== undefined && wildcardRegex(segment).test(pathSegment);
  });
}

function parseExpectationLine(
  rawLine: string,
  index: number,
  expectations: Expectation[],
  renames: RenameExpectation[],
  errors: string[],
): void {
  const line = rawLine.trim();

  if (!line || line.startsWith('#')) {
    return;
  }

  if (line.startsWith('R ')) {
    const renamePath = splitPath(line.slice(2));
    const renameParts = renamePath[3]?.split(/\s+->\s+/);

    if (renamePath.length !== 4 || renameParts?.length !== 2) {
      errors.push(`Line ${index + 1}: invalid rename expectation: ${line}`);

      return;
    }

    const prefix = renamePath.slice(0, 3);

    renames.push({
      line: index + 1,
      source: line,
      from: [...prefix, renameParts[0] ?? ''],
      to: [...prefix, renameParts[1] ?? ''],
    });

    return;
  }

  const match = line.match(/^([+~\-])\s+(.+?)(?:\s+=>\s+(.+))?$/);

  if (!match) {
    errors.push(`Line ${index + 1}: invalid expectation: ${line}`);

    return;
  }

  const path = splitPath(match[2] ?? '');

  if (path.length !== 4) {
    errors.push(`Line ${index + 1}: expected four path segments: ${line}`);

    return;
  }

  const hasExpectedValue = match[3] !== undefined;
  let expectedValue: unknown;

  if (hasExpectedValue) {
    try {
      expectedValue = JSON.parse(match[3] ?? '');
    } catch {
      errors.push(`Line ${index + 1}: invalid JSON value: ${line}`);

      return;
    }
  }

  expectations.push({
    line: index + 1,
    source: line,
    op: (match[1] ?? '+') as Expectation['op'],
    path,
    expectedValue,
    hasExpectedValue,
  });
}

function parseExpectations(
  source: string,
): {expectations: Expectation[]; renames: RenameExpectation[]; errors: string[]} {
  const expectations: Expectation[] = [];
  const renames: RenameExpectation[] = [];
  const errors: string[] = [];

  source.split(/\r?\n/).forEach((rawLine, index) => {
    parseExpectationLine(rawLine, index, expectations, renames, errors);
  });

  return {expectations, renames, errors};
}

function describeChange(change: SnapshotChange): string {
  return `${change.op} ${change.path.join(' :: ')}`;
}

export function checkExpected(changes: SnapshotChange[], source: string): string[] {
  const {expectations, renames, errors} = parseExpectations(source);
  const matchedChanges = new Set<SnapshotChange>();
  const matchedExpectations = new Set<number>();

  for (const expectation of expectations) {
    const matches = changes.filter((change) =>
      change.op === expectation.op && pathMatches(expectation.path, change.path)
    );

    if (matches.length === 0) {
      errors.push(`Line ${expectation.line}: expectation matched no changes: ${expectation.source}`);
      continue;
    }

    matchedExpectations.add(expectation.line);

    for (const change of matches) {
      matchedChanges.add(change);

      if (expectation.hasExpectedValue && !isDeepStrictEqual(expectation.expectedValue, change.after)) {
        errors.push(`Line ${expectation.line}: unexpected value for ${describeChange(change)}`);
      }
    }
  }

  for (const expectation of renames) {
    const removals = changes.filter((change) => change.op === '-' && pathMatches(expectation.from, change.path));
    const additions = changes.filter((change) => change.op === '+' && pathMatches(expectation.to, change.path));
    let foundPair = false;

    for (const removal of removals) {
      const addition = additions.find((candidate) =>
        candidate.path.slice(0, 3).every((part, index) => {
          return part === removal.path[index];
        })
      );

      if (!addition) {
        continue;
      }

      foundPair = true;
      matchedChanges.add(removal);
      matchedChanges.add(addition);

      if (!isDeepStrictEqual(removal.before, addition.after)) {
        errors.push(`Line ${expectation.line}: renamed values differ for ${removal.path.slice(0, 3).join(' :: ')}`);
      }
    }

    if (!foundPair) {
      errors.push(`Line ${expectation.line}: rename expectation matched no equal-path pair: ${expectation.source}`);
    } else {
      matchedExpectations.add(expectation.line);
    }
  }

  for (const change of changes) {
    if (!matchedChanges.has(change)) {
      errors.push(`Unexpected change: ${describeChange(change)}`);
    }
  }

  for (const expectation of [...expectations, ...renames]) {
    if (
      !matchedExpectations.has(expectation.line)
      && !errors.some((error) => error.startsWith(`Line ${expectation.line}:`))
    ) {
      errors.push(`Line ${expectation.line}: expectation matched no changes: ${expectation.source}`);
    }
  }

  return errors;
}
