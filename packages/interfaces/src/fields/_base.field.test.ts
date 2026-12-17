import {describe, expect, it, vi} from 'vitest';
import type {AccessPointEntity} from '../entity/wifi/access-point.entity';
import type {IpoeEntity} from '../entity/ethernet/ipoe.entity';
import type {VlanEntity} from '../entity/ethernet/vlan.entity';
import {WrappedStringField} from './basic/wrapped.string.field';
import {loadScenario, scenarioModel} from '../__characterization__/harness';

const model = scenarioModel('ethernet');
const wifiModel = scenarioModel('wifi');

describe('BaseField baseline', () => {
  it('computes the baseline without delayed init actions', () => {
    const vlan = model.fromResponses(loadScenario('ethernet').responses).get('GigabitEthernet0/Vlan1') as VlanEntity;

    expect(vlan.description.writeConfig(vlan.description.readConfig())).toEqual([]);
  });

  it('reads the baseline once', () => {
    const vlan = model.fromResponses(loadScenario('ethernet').responses).get('GigabitEthernet0/Vlan1') as VlanEntity;
    const spy = vi.spyOn(vlan.ip.mtu, 'readConfig');

    vlan.ip.mtu.writeConfig('1');
    vlan.ip.mtu.writeConfig('2');

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('IpoeField baseline sees the subclass configuration', () => {
    const scenario = loadScenario('ethernet');
    const ipoe = model.fromResponses(scenario.responses).get('GigabitEthernet1') as IpoeEntity;

    expect(ipoe.ipoe.writeConfig(ipoe.ipoe.readConfig())).toEqual([]);
  });

  it('ObjectListField deletion queries do not change list state', () => {
    const vlan = model.fromResponses(loadScenario('ethernet').responses).get('GigabitEthernet0/Vlan1') as VlanEntity;
    const original = vlan.ip.dns.getScalarList();
    const firstRecord = vlan.ip.dns.readConfig()[0];

    if (original[0] === undefined || original[1] === undefined || firstRecord === undefined) {
      throw new Error('Ethernet fixture must contain two DNS records');
    }

    expect(vlan.ip.dns.deleteOne(firstRecord)).not.toEqual([]);
    expect(vlan.ip.dns.getScalarList()).toEqual(original);

    const deleteAllQueries = vlan.ip.dns.deleteAll();

    expect(deleteAllQueries).not.toEqual([]);
    expect(vlan.ip.dns.getScalarList()).toEqual(original);
    expect(vlan.ip.dns.deleteAll()).toEqual(deleteAllQueries);
  });
});

describe('WrappedStringField', () => {
  it('reads wrapped config paths and preserves options', () => {
    const ap = wifiModel.fromResponses(loadScenario('wifi').responses)
      .get('WifiMaster0/AccessPoint0') as AccessPointEntity;

    expect(ap.wifi.psk.readConfig()).toBe('REDACTED');

    const field = new WrappedStringField(ap, 'mobile.operator', 'plmn', {defaultValue: 'x'});

    expect(field.getDefaultValue()).toBe('x');
  });
});
