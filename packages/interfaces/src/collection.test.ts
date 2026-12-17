import {describe, expect, it} from 'vitest';
import {loadScenario, scenarioModel} from './__characterization__/harness';
import type {ModelContext} from './context';
import {createEntityModel} from './entity-model';
import type {EntityDto} from './entity-model.types';
import {VlanEntity} from './entity/ethernet/vlan.entity';

class TwoArgumentVlan extends VlanEntity {
  constructor(dto: EntityDto, ctx: ModelContext) {
    super(dto, ctx);
  }
}

describe('InterfaceCollection', () => {
  it('keeps entity order and supports name lookup and iteration', () => {
    const model = scenarioModel('ethernet');
    const collection = model.fromResponses({
      show: {
        first: {id: 'GigabitEthernet0', type: 'GigabitEthernet'},
        second: {id: 'GigabitEthernet1', type: 'GigabitEthernet'},
      },
      sc: {},
    });

    expect(collection.ctx).toBe(model.context);
    expect(collection.size).toBe(2);
    expect(collection.entities.map((entity) => entity.name)).toEqual(['GigabitEthernet0', 'GigabitEthernet1']);
    expect([...collection].map((entity) => entity.name)).toEqual(['GigabitEthernet0', 'GigabitEthernet1']);
    expect(collection.get('GigabitEthernet1')).toBe(collection.entities[1]);
    expect(collection.get('missing')).toBeNull();
  });

  it('stores shared interlayer lists on the collection, outside entity DTOs', () => {
    const scenario = loadScenario('ethernet');
    const collection = scenarioModel('ethernet', scenario.runtime).fromResponses(scenario.responses);
    const ipoe = collection.get('GigabitEthernet1');

    expect(collection.ipoe).toHaveLength(1);
    expect(ipoe?.collection).toBe(collection);
    expect(ipoe?.dto).not.toHaveProperty('allIpoe');
    expect(ipoe?.dto).not.toHaveProperty('allIpvc');
  });

  it('attaches the collection after creating an entity with a two-argument subclass constructor', () => {
    const model = scenarioModel('ethernet');
    const collection = model.fromResponses({
      show: {parent: {id: 'GigabitEthernet0', type: 'GigabitEthernet'}},
      sc: {},
    });
    const parent = collection.get('GigabitEthernet0');

    if (!parent) {
      throw new Error('Test fixture is missing GigabitEthernet0');
    }

    const draft = collection.create(TwoArgumentVlan, {parent, index: 99});

    expect(draft.collection).toBe(collection);
    expect(draft.deviceEntities).toContain(parent);
    expect(draft.getEntityByName(parent.name)).toBe(parent);
  });
});

describe('InterfaceCollection plugin resolver', () => {
  it('attaches the collection after resolving a two-argument subclass through a plugin', () => {
    const {runtime} = loadScenario('ethernet');
    const model = createEntityModel({
      runtime: () => runtime,
      plugins: [{
        name: 'two-argument-vlan',
        entities: [{
          id: 'test:two-argument-vlan',
          priority: 1000,
          match: (dto) => dto.show['type'] === 'Vlan',
          ctor: TwoArgumentVlan,
        }],
      }],
    });
    const collection = model.fromResponses({
      show: {
        parent: {id: 'GigabitEthernet0', type: 'GigabitEthernet'},
        vlan: {id: 'GigabitEthernet0/Vlan1', type: 'Vlan'},
      },
      sc: {},
    });
    const vlan = collection.get('GigabitEthernet0/Vlan1');
    const parent = collection.get('GigabitEthernet0');

    expect(vlan).toBeInstanceOf(TwoArgumentVlan);
    expect(vlan?.collection).toBe(collection);
    expect(vlan?.getEntityByName('GigabitEthernet0')).toBe(parent);
  });
});
