import {describe, expect, it, vi} from 'vitest';
import type {RuntimeInput} from '../context';
import {VlanEntity} from '../entity/ethernet/vlan.entity';
import {ConnectField} from './mobile/connect.field';
import {StringField} from './basic/string.field';
import {StringListField} from './list/string.list.field';
import {component, custom, feature, unavailable} from './requirements';
import {loadScenario, scenarioModel} from '../__characterization__/harness';

const makeEthernet = () => {
  const scenario = loadScenario('ethernet');
  const runtime: RuntimeInput = {
    ...scenario.runtime,
    features: {...scenario.runtime.features},
    components: {...scenario.runtime.components},
  };
  const vlan = scenarioModel('ethernet', runtime)
    .fromResponses(scenario.responses)
    .find((entity) => entity.name === 'GigabitEthernet0/Vlan1');

  if (!(vlan instanceof VlanEntity)) {
    throw new Error('Ethernet fixture is missing GigabitEthernet0/Vlan1');
  }

  return {runtime, vlan};
};

describe('field requirements', () => {
  it('unavailable field writes nothing and reports it', () => {
    const {vlan} = makeEthernet();
    const field = new StringField(vlan, 'description', {requires: [unavailable()]});

    expect(field.isAvailable()).toBe(false);
    expect(field.writeConfig('x')).toEqual([]);
  });

  it('requires all requirements (AND)', () => {
    const {runtime, vlan} = makeEthernet();

    runtime.features = {wps: true};
    runtime.components = {};

    const field = new StringField(vlan, 'description', {requires: [feature('wps'), component('wifi')]});

    expect(field.isAvailable()).toBe(false);
    runtime.components = {wifi: true};
    expect(field.isAvailable()).toBe(true);
    expect(field.writeConfig('x')).not.toEqual([]);
  });

  it('custom requirement receives the field', () => {
    const {vlan} = makeEthernet();
    const check = vi.fn(() => true);
    const field = new StringField(vlan, 'description', {requires: [custom(check)]});

    field.isAvailable();

    expect(check).toHaveBeenCalledWith(field);
  });

  it('list methods of an unavailable field change nothing', () => {
    const {vlan} = makeEthernet();
    const field = new StringListField(vlan, 'ip.name-server', {requires: [unavailable()]});
    const before = field.getScalarList();
    const first = field.readConfig()[0];

    if (first === undefined) {
      throw new Error('Ethernet fixture must contain a DNS record');
    }

    expect(field.deleteAll()).toEqual([]);
    expect(field.deleteOne(first)).toEqual([]);
    expect(field.setScalarList(['1.1.1.1'])).toEqual([]);
    expect(field.getScalarList()).toEqual(before);
  });

  it('ConnectField respects requirements', () => {
    const scenario = loadScenario('mobile');
    const mobile = scenarioModel('mobile')
      .fromResponses(scenario.responses)
      .find((entity) => entity.name === 'CdcEthernet0');

    if (!mobile) {
      throw new Error('Mobile fixture is missing CdcEthernet0');
    }

    const field = new ConnectField(mobile, {requires: [unavailable()]});

    expect(field.isAvailable()).toBe(false);
    expect(field.writeConfig(true)).toEqual([]);
    expect(new ConnectField(mobile).writeConfig(true)).not.toEqual([]);
  });

  it('fields without requirements are available', () => {
    const {vlan} = makeEthernet();

    expect(vlan.description.isAvailable()).toBe(true);
  });
});
