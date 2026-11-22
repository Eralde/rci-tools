import {describe, expect, it} from 'vitest';
import {createEntityModel} from './entity-model';
import type {RuntimeInput} from './context';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import {NO_COMMAND} from './rci';

const runtime: RuntimeInput = {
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

const makeCollection = () => {
  const model = createEntityModel({runtime: () => runtime});
  const collection = model.fromResponses({
    show: {
      parent: {id: 'GigabitEthernet0', type: 'GigabitEthernet'},
      vlan: {id: 'GigabitEthernet0/Vlan1', type: 'Vlan'},
    },
    sc: {},
  });
  const parent = collection.find((entity) => entity.name === 'GigabitEthernet0');

  if (!parent) {
    throw new Error('Test fixture is missing GigabitEthernet0');
  }

  return {model, collection, parent};
};

describe('EntityModel.createEntity', () => {
  it('creates the next free child VLAN name and its insertion and deletion queries', () => {
    const {model, collection, parent} = makeCollection();

    const vlan = model.createEntity(collection, VlanEntity, {parent});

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
    const {model, collection, parent} = makeCollection();
    const vlan = model.createEntity(collection, VlanEntity, {parent});

    expect(vlan.description.writeConfig('x')).toEqual([
      {
        path: 'interface',
        data: {description: 'x', name: 'GigabitEthernet0/Vlan2'},
        extractData: false,
      },
    ]);
  });

  it('rejects an explicit index when that child VLAN name already exists', () => {
    const {model, collection, parent} = makeCollection();

    expect(() => model.createEntity(collection, VlanEntity, {parent, index: 1}))
      .toThrow('Can\'t create Vlan entity with used index = 1');
  });
});
