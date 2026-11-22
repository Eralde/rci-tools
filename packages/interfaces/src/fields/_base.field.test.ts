import {describe, expect, it, vi} from 'vitest';
import type {AccessPointEntity} from '../entity/wifi/access-point.entity';
import type {IpoeEntity} from '../entity/ethernet/ipoe.entity';
import type {VlanEntity} from '../entity/ethernet/vlan.entity';
import {WrappedStringField} from './basic/wrapped.string.field';
import {scenarioDto, scenarioModel} from '../__characterization__/harness';

const model = scenarioModel('ethernet');
const dtoOf = (name: string) => scenarioDto('ethernet', name);
const wifiModel = scenarioModel('wifi');
const wifiDtoOf = (name: string) => scenarioDto('wifi', name);

describe('BaseField baseline', () => {
  it('computes the baseline without delayed init actions', () => {
    const vlan = model.fromDto(dtoOf('GigabitEthernet0/Vlan1')) as VlanEntity;

    expect(vlan.description.writeConfig(vlan.description.readConfig())).toEqual([]);
  });

  it('reads the baseline once', () => {
    const vlan = model.fromDto(dtoOf('GigabitEthernet0/Vlan1')) as VlanEntity;
    const spy = vi.spyOn(vlan.ip.mtu, 'readConfig');

    vlan.ip.mtu.writeConfig('1');
    vlan.ip.mtu.writeConfig('2');

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('IpoeField baseline sees the subclass configuration', () => {
    const ipoe = model.fromDto(dtoOf('GigabitEthernet1')) as IpoeEntity;

    expect(ipoe.ipoe.writeConfig(ipoe.ipoe.readConfig())).toEqual([]);
  });

  it('ObjectListField keeps deletions as working state', () => {
    const vlan = model.fromDto(dtoOf('GigabitEthernet0/Vlan1')) as VlanEntity;
    const [first, second] = vlan.ip.dns.getScalarList();
    const firstRecord = vlan.ip.dns.readConfig()[0];

    if (first === undefined || second === undefined || firstRecord === undefined) {
      throw new Error('Ethernet fixture must contain two DNS records');
    }

    expect(vlan.ip.dns.deleteOne(firstRecord)).not.toEqual([]);
    expect(vlan.ip.dns.getScalarList()).toEqual([second]);
    expect(vlan.ip.dns.deleteAll()).not.toEqual([]);
    expect(vlan.ip.dns.deleteAll()).toEqual([]);
  });
});

describe('WrappedStringField', () => {
  it('reads wrapped config paths and preserves options', () => {
    const ap = wifiModel.fromDto(wifiDtoOf('WifiMaster0/AccessPoint0')) as AccessPointEntity;

    expect(ap.wifi.psk.readConfig()).toBe('REDACTED');

    const field = new WrappedStringField(ap, 'mobile.operator', 'plmn', {defaultValue: 'x'});

    expect(field.getDefaultValue()).toBe('x');
  });
});
