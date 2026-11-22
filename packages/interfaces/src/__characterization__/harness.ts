import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {type DeviceResponses, type EntityModel, createEntityModel} from '../entity-model';
import type {RuntimeInput} from '../context';
import type {EntityDto, InterfaceEntityType} from '../entity-model.types';
import {serialize} from './serialize';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

export const DEFAULT_RUNTIME: RuntimeInput = {
  mode: 'router',
  components: {},
  features: {},
  constants: {
    MASTER: 'WifiMaster0',
    WAN: 'WAN',
    WAN_DESCRIPTION: 'WAN',
    LAN_DESCRIPTION: 'Home',
    GUEST: 'Guest',
    GUEST_DESCRIPTION: 'Guest',
    INTERNAL_LTE_DESCRIPTION: 'LTE',
  },
};

export interface ProbeContext {
  model: EntityModel;
  collection: InterfaceEntityType[];
  scenario: string;
}

// The probes intentionally exercise the legacy public surface, which has many mixin-specific types.
export type EntityProbe = (entity: unknown, ctx: ProbeContext) => unknown;
export type ClassProbe = (ctx: ProbeContext) => unknown;

export interface ClassProbes {
  ctor: abstract new(...args: never[]) => object;
  entity: (entity: object, ctx: ProbeContext) => Record<string, EntityProbe>;
  static?: Record<string, ClassProbe>;
}

function readJson<T>(filePath: string): T {
  if (!existsSync(filePath)) {
    return {} as T;
  }

  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

export function loadScenario(name: string): {responses: DeviceResponses; runtime: RuntimeInput} {
  const scenarioDir = join(FIXTURES_DIR, name);
  const responses: DeviceResponses = {
    show: readJson(join(scenarioDir, 'show_interface.json')),
    sc: readJson(join(scenarioDir, 'show_sc_interface.json')),
    ipoe: readJson(join(scenarioDir, 'show_sc_interface_ipoe.json')),
    ipvc: readJson(join(scenarioDir, 'show_sc_interface_ipvc.json')),
  };
  const runtime = {...DEFAULT_RUNTIME, ...readJson<Partial<RuntimeInput>>(join(scenarioDir, 'runtime.json'))};

  return {responses, runtime};
}

export function scenarioModel(name: string, runtime?: RuntimeInput): EntityModel {
  const scenarioRuntime = runtime ?? loadScenario(name).runtime;

  return createEntityModel({runtime: () => scenarioRuntime});
}

function makeScenario(name: string): {model: EntityModel; collection: InterfaceEntityType[]} {
  const {responses, runtime} = loadScenario(name);
  const model = scenarioModel(name, runtime);

  return {model, collection: model.fromResponses(responses)};
}

export function buildScenario(name: string): InterfaceEntityType[] {
  return makeScenario(name).collection;
}

export function scenarioDto(name: string, entityName: string): EntityDto {
  const {responses, runtime} = loadScenario(name);
  const dto = scenarioModel(name, runtime).toDtoList(responses)
    .find((item) => item.show['id'] === entityName);

  if (!dto) {
    throw new Error(`Scenario "${name}" has no entity "${entityName}"`);
  }

  return dto;
}

function asThrows(error: unknown): {$throws: string} {
  return {$throws: error instanceof Error ? error.message : String(error)};
}

function runEntityProbes(
  scenario: string,
  entityName: string,
  entityProbes: Record<string, EntityProbe>,
  reverse: boolean,
): Record<string, Record<string, unknown>> {
  const entityProbeEntries = Object.entries(entityProbes);
  const orderedEntityProbes = reverse ? entityProbeEntries.reverse() : entityProbeEntries;
  const entityResult: Record<string, unknown> = {};

  for (const [probeId, probe] of orderedEntityProbes) {
    const fresh = makeScenario(scenario);
    const freshCollection = fresh.collection;
    const entity = freshCollection.find((candidate) => candidate.name === entityName);

    if (!entity) {
      entityResult[probeId] = {$throws: `Scenario "${scenario}" has no entity "${entityName}"`};
      continue;
    }

    try {
      entityResult[probeId] = serialize(probe(entity, {
        model: fresh.model,
        collection: freshCollection,
        scenario,
      }));
    } catch (error) {
      entityResult[probeId] = asThrows(error);
    }
  }

  return {[entityName]: entityResult};
}

function runStaticProbes(scenario: string, classProbes: ClassProbes, reverse: boolean): Record<string, unknown> {
  const staticResult: Record<string, unknown> = {};
  const staticProbeEntries = Object.entries(classProbes.static ?? {});
  const orderedStaticProbes = reverse ? staticProbeEntries.reverse() : staticProbeEntries;

  for (const [probeId, probe] of orderedStaticProbes) {
    const fresh = makeScenario(scenario);

    try {
      staticResult[probeId] = serialize(probe({
        model: fresh.model,
        collection: fresh.collection,
        scenario,
      }));
    } catch (error) {
      staticResult[probeId] = asThrows(error);
    }
  }

  return staticResult;
}

export function runProbes(
  scenarios: string[],
  probes: ClassProbes[],
  options: {reverse?: boolean} = {},
): Record<string, Record<string, Record<string, Record<string, unknown>>>> {
  const result: Record<string, Record<string, Record<string, Record<string, unknown>>>> = {};

  for (const scenario of scenarios) {
    const scenarioResult: Record<string, Record<string, Record<string, unknown>>> = {};
    const sample = makeScenario(scenario);

    for (const classProbes of probes) {
      const className = classProbes.ctor.name;
      const entities = sample.collection
        .filter((entity) => entity.constructor === classProbes.ctor);

      if (entities.length === 0) {
        continue;
      }

      const classResult: Record<string, Record<string, unknown>> = {};

      for (const entity of entities) {
        const entityProbes = classProbes.entity(entity, {
          model: sample.model,
          collection: sample.collection,
          scenario,
        });

        Object.assign(
          classResult,
          runEntityProbes(scenario, entity.name, entityProbes, options.reverse ?? false),
        );
      }

      if (classProbes.static) {
        classResult['$static'] = runStaticProbes(scenario, classProbes, options.reverse ?? false);
      }

      scenarioResult[className] = classResult;
    }

    result[scenario] = scenarioResult;
  }

  return result;
}
