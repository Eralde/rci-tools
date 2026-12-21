import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {type DeviceResponses, type EntityModel, createEntityModel} from '../entity-model';
import type {DeviceProfile} from '../context';
import type {GenericObject} from '../rci';

export const FIXTURE_SCENARIOS = ['wireless', 'ethernet', 'all-types', 'status-details'] as const;

export type ScenarioName = typeof FIXTURE_SCENARIOS[number];

export interface FixtureScenario {
  responses: DeviceResponses;
  runtime: DeviceProfile;
}

const FIXTURES_DIR = dirname(fileURLToPath(import.meta.url));

const DEFAULT_RUNTIME: DeviceProfile = {mode: 'router', components: {}, features: {}};

function readJson<T>(filePath: string): T | undefined {
  if (!existsSync(filePath)) {
    return undefined;
  }

  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

export function loadScenario(name: ScenarioName): FixtureScenario {
  const scenarioDir = join(FIXTURES_DIR, name);
  const show = readJson<GenericObject>(join(scenarioDir, 'show_interface.json')) ?? {};
  const sc = readJson<GenericObject>(join(scenarioDir, 'show_sc_interface.json')) ?? {};
  const ipoe = readJson<GenericObject>(join(scenarioDir, 'show_sc_interface_ipoe.json')) ?? {};
  const ipvc = readJson<GenericObject>(join(scenarioDir, 'show_sc_interface_ipvc.json'));
  const responses: DeviceResponses = ipvc === undefined ? {show, sc, ipoe} : {show, sc, ipoe, ipvc};
  const runtime = {...DEFAULT_RUNTIME, ...readJson<Partial<DeviceProfile>>(join(scenarioDir, 'runtime.json'))};

  return {responses, runtime};
}

export function scenarioModel(name: ScenarioName, runtime?: DeviceProfile): EntityModel {
  return createEntityModel({runtime: () => runtime ?? loadScenario(name).runtime});
}
