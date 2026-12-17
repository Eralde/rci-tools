import {describe, expect, it} from 'vitest';
import {createEntityModel} from './entity-model';
import type {RuntimeInput} from './context';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import {NO_COMMAND} from './rci';
import {fromResults, type InterfaceReadResults} from './read-recipe';
import {loadScenario, scenarioModel} from './__characterization__/harness';
import {SCENARIOS} from './__characterization__/probes';

const runtime: RuntimeInput = {
  mode: 'router',
  components: {},
  features: {},
};

const makeCollection = () => {
  const model = createEntityModel({runtime: () => runtime});
  const collection = model.fromResponses({
    show: {
      parent: {id: 'GigabitEthernet0', type: 'GigabitEthernet'},
      vlan: {id: 'GigabitEthernet0/Vlan1', type: 'Vlan'},
    },
    sc: {},
  });
  const parent = collection.get('GigabitEthernet0');

  if (!parent) {
    throw new Error('Test fixture is missing GigabitEthernet0');
  }

  return {model, collection, parent};
};

const freezeRecursively = (value: unknown, seen = new WeakSet<object>()): void => {
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return;
  }

  seen.add(value);
  Object.values(value as Record<string, unknown>).forEach((item) => freezeRecursively(item, seen));
  Object.freeze(value);
};

const expectPublicGettersNotToThrow = (entity: object, scenarioName: string): void => {
  let prototype = Object.getPrototypeOf(entity) as object | null;

  while (prototype && prototype !== Object.prototype) {
    for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(prototype))) {
      if (descriptor.get) {
        expect(() => {
          Reflect.get(entity, name);
        }, `${scenarioName}: ${name}`).not.toThrow();
      }
    }

    prototype = Object.getPrototypeOf(prototype) as object | null;
  }
};

describe('InterfaceCollection.create', () => {
  it('creates the next free child VLAN name and its insertion and deletion queries', () => {
    const {collection, parent} = makeCollection();

    const vlan = collection.create(VlanEntity, {parent});

    expect(vlan.name).toBe('GigabitEthernet0/Vlan2');
    expect(vlan.lifecycle.makeCreationQueries()).toEqual([
      {
        path: 'interface',
        data: {name: 'GigabitEthernet0/Vlan2'},
        extractData: false,
      },
    ]);
    expect(vlan.lifecycle.makeDeletionQueries()).toEqual([
      {
        path: 'interface',
        data: {...NO_COMMAND, name: 'GigabitEthernet0/Vlan2'},
        extractData: false,
      },
    ]);
  });

  it('writes the description configuration query', () => {
    const {collection, parent} = makeCollection();
    const vlan = collection.create(VlanEntity, {parent});

    expect(vlan.description.writeConfig('x')).toEqual([
      {
        path: 'interface',
        data: {description: 'x', name: 'GigabitEthernet0/Vlan2'},
        extractData: false,
      },
    ]);
  });

  it('rejects an explicit index when that child VLAN name already exists', () => {
    const {collection, parent} = makeCollection();

    expect(() => collection.create(VlanEntity, {parent, index: 1}))
      .toThrow('Can\'t create Vlan entity with used index = 1');
  });
});

describe('EntityModel immutable replies', () => {
  it('builds every fixture from frozen replies and reads every entity getter', () => {
    for (const scenarioName of SCENARIOS) {
      const {responses, runtime: fixtureRuntime} = loadScenario(scenarioName);
      const model = scenarioModel(scenarioName, fixtureRuntime);

      freezeRecursively(responses);

      const fromResponses = model.fromResponses(responses);

      expect(fromResponses.entities.length, `${scenarioName}: fromResponses`).toBeGreaterThan(0);

      fromResponses.entities.forEach((entity) => expectPublicGettersNotToThrow(entity, scenarioName));

      const results: InterfaceReadResults = {
        show: responses.show,
        sc: responses.sc,
        ipoe: responses.ipoe ?? {},
        ...(responses.ipvc === undefined ? {} : {ipvc: responses.ipvc}),
      };

      freezeRecursively(results);

      const fromReadResults = model.fromResponses(fromResults(results));

      expect(fromReadResults.entities.length, `${scenarioName}: fromResults`).toBeGreaterThan(0);

      fromReadResults.entities.forEach((entity) => expectPublicGettersNotToThrow(entity, scenarioName));
    }
  });
});
