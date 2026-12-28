import {describe, expect, it, vi} from 'vitest';
import type {DeviceProfile} from '../context';
import {createEntityModel} from '../entity-model';
import {AccessPointEntity} from '../entity/wifi/access-point.entity';
import {SegmentEntity} from '../entity/segment/segment.entity';
import {WifiStationEntity} from '../entity/wifi/wifi-station.entity';
import {VlanEntity} from '../entity/ethernet/vlan.entity';
import {ConnectField} from './mobile/connect.field';
import {StringField} from './basic/string.field';
import {StringListField} from './list/string.list.field';
import {component, custom, feature, unavailable} from './requirements';
import {loadScenario, scenarioModel} from '../__fixtures__/loader';

const makeEthernet = () => {
  const scenario = loadScenario('ethernet');
  const runtime: DeviceProfile = {
    ...scenario.runtime,
    features: {...scenario.runtime.features},
    components: {...scenario.runtime.components},
  };
  const vlan = scenarioModel('ethernet', runtime)
    .fromResponses(scenario.responses)
    .get('GigabitEthernet0/Vlan1');

  if (!(vlan instanceof VlanEntity)) {
    throw new Error('Ethernet fixture is missing GigabitEthernet0/Vlan1');
  }

  return {runtime, vlan};
};

const makeWireless = () => {
  const scenario = loadScenario('wireless');
  const runtime: DeviceProfile = {
    ...scenario.runtime,
    features: {...scenario.runtime.features},
    components: {...scenario.runtime.components, 'wpa-eap': true},
  };
  const collection = scenarioModel('wireless', runtime).fromResponses(scenario.responses);

  return {runtime, interfaces: collection};
};

const makeMobile = () => {
  const runtime: DeviceProfile = {mode: 'router', components: {}, features: {}};
  const collection = createEntityModel({runtime: () => runtime}).fromResponses({
    show: {CdcEthernet0: {id: 'CdcEthernet0', type: 'CdcEthernet'}},
    sc: {},
  });
  const mobile = collection.get('CdcEthernet0');

  if (!mobile) {
    throw new Error('Inline fixture is missing CdcEthernet0');
  }

  return mobile;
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
    const mobile = makeMobile();

    const field = new ConnectField(mobile, {requires: [unavailable()]});

    expect(field.isAvailable()).toBe(false);
    expect(field.writeConfig(false)).toEqual([]);
    expect(new ConnectField(mobile).writeConfig(false)).not.toEqual([]);
  });

  it('fields without requirements are available', () => {
    const {vlan} = makeEthernet();

    expect(vlan.description.isAvailable()).toBe(true);
  });
});

describe('isp.global requirements', () => {
  it('needs router mode on modelled interfaces', () => {
    const runtime: DeviceProfile = {mode: 'router', components: {}, features: {}};
    const vlan = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {Vlan0: {id: 'Vlan0', type: 'Vlan', global: true}},
        sc: {},
      })
      .get('Vlan0');

    if (!(vlan instanceof VlanEntity)) {
      throw new Error('Inline fixture is missing VlanEntity Vlan0');
    }

    expect(vlan.isp.global.isAvailable()).toBe(true);

    runtime.mode = 'client';

    expect(vlan.isp.global.isAvailable()).toBe(false);
    expect(vlan.isp.global.writeConfig({isEnabled: true, order: -1})).toEqual([]);
  });
});

describe('requirements on entity fields', () => {
  it('segment RADIUS fields need the wpa-eap component', () => {
    const {runtime, interfaces} = makeWireless();
    const segment = interfaces.get('Bridge0');

    if (!(segment instanceof SegmentEntity)) {
      throw new Error('Wireless fixture is missing SegmentEntity Bridge0');
    }

    expect(segment.radiusServerAddress.isAvailable()).toBe(true);
    expect(segment.radiusServerPort.isAvailable()).toBe(true);
    expect(segment.radiusSecret.isAvailable()).toBe(true);

    runtime.components = {};

    expect(segment.radiusServerAddress.isAvailable()).toBe(false);
    expect(segment.radiusServerPort.isAvailable()).toBe(false);
    expect(segment.radiusSecret.isAvailable()).toBe(false);
    expect(segment.radiusSecret.writeConfig('x')).toEqual([]);
  });

  it('iappKey needs the wifi_ft feature', () => {
    const {runtime, interfaces} = makeWireless();
    const segment = interfaces.get('Bridge0');

    if (!(segment instanceof SegmentEntity)) {
      throw new Error('Wireless fixture is missing SegmentEntity Bridge0');
    }

    runtime.features = {};

    expect(segment.iappKey.isAvailable()).toBe(false);

    runtime.features = {wifi_ft: true};

    expect(segment.iappKey.isAvailable()).toBe(true);
    expect(segment.iappKey.writeConfig('x')).not.toEqual([]);
  });

  it('mlo needs the wifi7 feature', () => {
    const {runtime, interfaces} = makeWireless();
    const accessPoint = interfaces.get('WifiMaster0/AccessPoint0');

    if (!(accessPoint instanceof AccessPointEntity)) {
      throw new Error('Wireless fixture is missing AccessPointEntity WifiMaster0/AccessPoint0');
    }

    runtime.features = {};

    expect(accessPoint.mlo.isAvailable()).toBe(false);

    runtime.features = {wifi7: true};

    expect(accessPoint.mlo.isAvailable()).toBe(true);
    expect(accessPoint.mlo.writeConfig(true)).not.toEqual([]);
  });

  it('standby needs router mode', () => {
    const {runtime, interfaces} = makeWireless();
    const station = interfaces.get('WifiMaster0/WifiStation0');

    if (!(station instanceof WifiStationEntity)) {
      throw new Error('Wireless fixture is missing WifiStationEntity WifiMaster0/WifiStation0');
    }

    runtime.mode = 'router';

    expect(station.isp.standby.isAvailable()).toBe(true);

    runtime.mode = 'client';

    expect(station.isp.standby.isAvailable()).toBe(false);
    expect(station.isp.standby.writeConfig({isEnabled: false, timeout: 0})).toEqual([]);
  });
});
