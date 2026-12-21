import {describe, expect, it} from 'vitest';
import type {DeviceProfile} from './context';
import {createEntityModel} from './entity-model';
import {type SnapshotQueryKey, fromResults, snapshotQueries} from './snapshot-recipe';
import {FIXTURE_SCENARIOS, loadScenario} from './__fixtures__/loader';

const NON_DSL_QUERIES = [
  {key: 'show', group: 'live', path: 'show.interface', data: {details: 'yes'}},
  {key: 'sc', group: 'config', path: 'show.sc.interface'},
  {key: 'ipoe', group: 'config', path: 'show.sc.interface.ipoe'},
];

describe('interface read recipe', () => {
  it.each([
    {name: 'non-DSL', components: {}},
    {name: 'DSL', components: {dsl: true}},
    {name: 'USB DSL', components: {usbdsl: true}},
  ])('returns stable core queries for $name devices', ({components}) => {
    const runtime: DeviceProfile = {mode: 'router', components, features: {}};
    const queries = snapshotQueries(runtime);

    if (['dsl', 'usbdsl'].some((component) => runtime.components[component])) {
      expect(queries).toEqual([
        ...NON_DSL_QUERIES,
        {key: 'ipvc', group: 'config', path: 'show.sc.interface.ipvc'},
      ]);

      return;
    }

    expect(queries).toEqual(NON_DSL_QUERIES);
  });

  it('converts fixture replies into the same model collections as fromResponses', () => {
    for (const scenario of FIXTURE_SCENARIOS) {
      const {responses, runtime} = loadScenario(scenario);
      const results: Partial<Record<SnapshotQueryKey, Record<string, unknown>>> = {};

      snapshotQueries(runtime).forEach(({key}) => {
        const reply = responses[key];

        if (reply !== undefined) {
          results[key] = reply;
        }
      });

      const model = createEntityModel({runtime: () => runtime});
      const fromRecipe = model.fromResponses(fromResults(results));
      const direct = model.fromResponses(responses);
      const summarize = (collection: typeof direct): unknown => ({
        entities: collection.entities.map((entity) => ({
          name: entity.name,
          type: entity.type,
          status: entity.getStatus(),
          description: entity.description.readConfig(),
        })),
        ipoe: collection.ipoe,
        ipvc: collection.ipvc,
      });

      expect(model.toDtoList(fromResults(results))).toEqual(model.toDtoList(responses));
      expect(summarize(fromRecipe)).toEqual(summarize(direct));
    }
  });

  it('allows the optional ipvc reply to be absent', () => {
    expect(fromResults({show: {}, sc: {}, ipoe: {}})).toEqual({show: {}, sc: {}, ipoe: {}});
  });

  it.each(['show', 'sc', 'ipoe'] as const)('reports a missing required %s reply', (key) => {
    const results: Partial<Record<SnapshotQueryKey, Record<string, unknown>>> = {
      show: {},
      sc: {},
      ipoe: {},
    };

    delete results[key];

    expect(() => fromResults(results)).toThrow(`fromResults: missing required reply "${key}"`);
  });
});
