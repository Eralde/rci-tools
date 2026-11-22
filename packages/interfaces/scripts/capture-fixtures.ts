import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {redact} from './redact';

const FIXTURE_FILES = [
  {path: '/rci/show/interface', fileName: 'show_interface.json'},
  {path: '/rci/show/sc/interface', fileName: 'show_sc_interface.json'},
  {path: '/rci/show/sc/interface/ipoe', fileName: 'show_sc_interface_ipoe.json', optional: true},
  {path: '/rci/show/sc/interface/ipvc', fileName: 'show_sc_interface_ipvc.json', optional: true},
] as const;

const OPTIONAL_FIXTURE_FILES = new Set(['show_sc_interface_ipoe.json', 'show_sc_interface_ipvc.json']);
const VERSION_PATH = '/rci/show/version';
const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../src/__characterization__/fixtures');
const CONSTANTS = {
  MASTER: 'WifiMaster0',
  WAN: 'WAN',
  WAN_DESCRIPTION: 'WAN',
  LAN_DESCRIPTION: 'Home',
  GUEST: 'Guest',
  GUEST_DESCRIPTION: 'Guest',
  INTERNAL_LTE_DESCRIPTION: 'LTE',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function shouldSkipOptionalFixture(fileName: string, status: number): boolean {
  return OPTIONAL_FIXTURE_FILES.has(fileName) && status === 404;
}

function readComponents(version: unknown): Record<string, boolean> {
  const ndw = isRecord(version) && isRecord(version['ndw']) ? version['ndw'] : {};
  const names = typeof ndw['components'] === 'string'
    ? ndw['components'].split(',').map((name) => name.trim()).filter(Boolean)
    : [];

  return Object.fromEntries(names.map((name) => [name, true]));
}

async function getJson(baseUrl: URL, path: string): Promise<unknown> {
  const url = new URL(path, baseUrl);
  const response = await fetch(url, {method: 'GET', headers: {Accept: 'application/json'}});

  if (!response.ok) {
    throw new Error(`GET ${url} failed with HTTP ${response.status}`);
  }

  return await response.json() as unknown;
}

type FixtureResult = {kind: 'captured'; fileName: string; value: unknown} | {kind: 'skipped'; fileName: string};

async function getFixture(
  baseUrl: URL,
  fixture: (typeof FIXTURE_FILES)[number],
): Promise<FixtureResult> {
  const url = new URL(fixture.path, baseUrl);
  const response = await fetch(url, {method: 'GET', headers: {Accept: 'application/json'}});

  if (shouldSkipOptionalFixture(fixture.fileName, response.status)) {
    return {kind: 'skipped', fileName: fixture.fileName};
  }

  if (!response.ok) {
    throw new Error(`GET ${url} failed with HTTP ${response.status}`);
  }

  return {kind: 'captured', fileName: fixture.fileName, value: await response.json() as unknown};
}

async function capture(baseUrlText: string, scenario: string): Promise<string[]> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(scenario)) {
    throw new Error('Scenario must start with a letter or number and contain only letters, numbers, _ or -.');
  }

  const baseUrl = new URL(baseUrlText);

  if (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') {
    throw new Error('URL must use http or https.');
  }

  const [responses, version] = await Promise.all([
    Promise.all(FIXTURE_FILES.map((fixture) => getFixture(baseUrl, fixture))),
    getJson(baseUrl, VERSION_PATH),
  ]);
  const runtime = {
    mode: 'router',
    components: readComponents(version),
    features: {},
    constants: CONSTANTS,
  };
  const scenarioDir = join(FIXTURES_DIR, scenario);
  const fixtureFiles = responses.flatMap((response) => response.kind === 'captured'
    ? [[response.fileName, response.value] as const]
    : []);
  const files = [
    ...fixtureFiles,
    ['runtime.json', runtime] as const,
  ];

  for (const response of responses) {
    if (response.kind === 'skipped') {
      console.log(`Skipped ${response.fileName}: 404`);
    }
  }

  await mkdir(scenarioDir, {recursive: true});

  for (const [fileName, value] of files) {
    await writeFile(join(scenarioDir, fileName), `${JSON.stringify(redact(value), null, 2)}\n`, 'utf8');
  }

  return files.map(([fileName]) => join(scenarioDir, fileName));
}

async function main(): Promise<void> {
  const [, , url, scenario, ...extraArgs] = process.argv;

  if (!url || !scenario || extraArgs.length > 0) {
    throw new Error('Usage: npx tsx scripts/capture-fixtures.ts <url> <scenario>');
  }

  const files = await capture(url, scenario);

  for (const file of files) {
    console.log(`Saved ${file}`);
  }
}

const scriptPath = process.argv[1];

if (scriptPath && import.meta.url === pathToFileURL(resolve(scriptPath)).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
