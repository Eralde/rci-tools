import {describe, expect, it} from 'vitest';
import type {VlanEntity} from '../../entity/ethernet/vlan.entity';
import {loadScenario, scenarioModel} from '../../__fixtures__/loader';
import {StringListField} from './string.list.field';

const vlanEntity = (): VlanEntity => {
  const {responses, runtime} = loadScenario('ethernet');
  const vlan = scenarioModel('ethernet', runtime)
    .fromResponses(responses)
    .get('GigabitEthernet0/Vlan1');

  if (!vlan) {
    throw new Error('Ethernet fixture is missing GigabitEthernet0/Vlan1');
  }

  return vlan as VlanEntity;
};

describe('ObjectListField query builders', () => {
  it('builds delete-all query without changing the configured list', () => {
    const field = vlanEntity().ip.dns;
    const original = field.readConfig();
    const originalScalars = field.getScalarList();
    const originalWriteQueries = field.writeConfig(original);

    expect(originalWriteQueries).toEqual([]);
    expect(field.deleteAll()).toEqual([
      {
        path: 'interface',
        data: {ip: {'name-server': {no: true}}, name: 'GigabitEthernet0/Vlan1'},
        extractData: false,
      },
    ]);
    expect(field.getScalarList()).toEqual(originalScalars);
    expect(field.readConfig()).toEqual(original);
    expect(field.writeConfig(original)).toEqual(originalWriteQueries);
  });

  it('builds delete-one query without changing the configured list', () => {
    const field = vlanEntity().ip.dns;
    const original = field.readConfig();
    const originalScalars = field.getScalarList();
    const first = original[0];

    if (!first) {
      throw new Error('Ethernet fixture must contain a DNS record');
    }

    const originalWriteQueries = field.writeConfig(original);

    expect(field.deleteOne(first)).toEqual([
      {
        path: 'interface',
        data: {
          ip: {'name-server': [{...first, no: true}]},
          name: 'GigabitEthernet0/Vlan1',
        },
        extractData: false,
      },
    ]);
    expect(field.getScalarList()).toEqual(originalScalars);
    expect(field.readConfig()).toEqual(original);
    expect(field.writeConfig(original)).toEqual(originalWriteQueries);
  });
});

describe('ObjectListField addOne', () => {
  it('adds one missing item without changing the configured list', () => {
    const field = vlanEntity().ip.dns;
    const original = field.readConfig();
    const item = {'name-server': '192.0.2.53', 'port': ''};

    expect(field.addOne(item)).toEqual([{
      path: 'interface',
      data: {ip: {'name-server': [item]}, name: 'GigabitEthernet0/Vlan1'},
      extractData: false,
    }]);

    const first = original[0];

    if (first === undefined) {
      throw new Error('Ethernet fixture must contain a DNS record');
    }

    expect(field.addOne(first)).toEqual([]);
    expect(field.readConfig()).toEqual(original);
  });

  it('keeps empty delete queries empty for StringListField', () => {
    const field = new StringListField(vlanEntity(), 'ip.missing-list');

    expect(field.deleteAll()).toEqual([]);
    expect(field.deleteOne('missing')).toEqual([]);
    expect(field.getScalarList()).toEqual([]);
  });
});
