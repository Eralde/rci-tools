import {describe, expect, it} from 'vitest';
import {createEntityModel} from './entity-model';
import type {DeviceProfile} from './context';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import {IpoeEntity} from './entity/ethernet/ipoe.entity';
import {DslEntity} from './entity/dsl/dsl.entity';
import {IpvcEntity} from './entity/dsl/ipvc.entity';
import {CommonEntity} from './entity/common.entity';
import {SegmentEntity} from './entity/segment/segment.entity';
import {BridgeEntity} from './entity/bridge.entity';
import {PortEntity} from './entity/port.entity';
import {AccessPointEntity} from './entity/wifi/access-point.entity';
import {WifiStationEntity} from './entity/wifi/wifi-station.entity';
import {Include, Ipv4, Isp, Wifi} from './capabilities';
import {NO_COMMAND} from './rci';
import {ENTITY_STATUS} from './entity-status';
import {type SnapshotResults, fromResults} from './snapshot-recipe';
import {Capability, has} from './capability';
import {BaseField} from './fields';
import {FIXTURE_SCENARIOS, loadScenario, scenarioModel} from './__fixtures__/loader';
import {UsbModemEntity} from './entity/mobile/usb-modem.entity';
import {UsbLteEntity} from './entity/mobile/usb-lte.entity';
import {ClatEntity} from './entity/ip46/clat.entity';
import {YotaEntity} from './entity/mobile/yota.entity';
import {WifiMasterEntity} from './entity/wifi/wifi-master.entity';

const runtime: DeviceProfile = {
  mode: 'router',
  components: {},
  features: {},
};

const ALL_TYPE_CLASS_NAMES = [
  'AccessPointEntity',
  'BridgeEntity',
  'CdcEthernetEntity',
  'ClatEntity',
  'DslEntity',
  'DsliteEntity',
  'FastEthernetEntity',
  'GigabitEthernetEntity',
  'IpoeEntity',
  'IpvcEntity',
  'L2tpEntity',
  'MaptEntity',
  'PortEntity',
  'PppoeEntity',
  'PptpEntity',
  'PvcEntity',
  'SegmentEntity',
  'UsbLteEntity',
  'UsbModemEntity',
  'UsbQmiEntity',
  'VlanEntity',
  'WifiMasterEntity',
  'WifiStationEntity',
  'WireguardEntity',
  'XGigabitEthernetEntity',
  'YotaEntity',
];

const liveStateResponses = {
  show: {
    Bridge0: {
      id: 'Bridge0',
      type: 'Bridge',
      group: '',
      uptime: '0',
      mac: '',
      usedby: ['Bridge1', '', 4],
      address: '',
      mask: '',
      conflict: {interface: ''},
    },
    Bridge1: {
      id: 'Bridge1',
      type: 'Bridge',
      address: '192.0.2.2',
      mask: '255.255.255.0',
      priority: '0',
      conflict: {interface: 'Bridge0'},
    },
    UsbLte0: {
      'id': 'UsbLte0',
      'type': 'UsbLte',
      'imei': '',
      'product': 10,
      'mobile': '',
      'apn': '',
      'operator': null,
      'signal-level': '0',
      'sim': '',
      'pin-attempts': '0',
      'phone': '',
      'plugged': '',
    },
    Clat0: {
      id: 'Clat0',
      type: 'Clat',
      clat: {'ipv6-address': '', 'ipv6-remote-prefix': 0},
    },
    Dsl0: {id: 'Dsl0', type: 'Dsl', opmode: ''},
    Yota0: {id: 'Yota0', type: 'Yota'},
  },
  sc: {
    Bridge0: {ip: {address: {address: '198.51.100.1', mask: '255.255.255.0'}}},
    Bridge1: {},
  },
};

const createLiveStateCollection = () => {
  return createEntityModel({runtime: () => runtime}).fromResponses(liveStateResponses);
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
        expect(
          () => {
            Reflect.get(entity, name);
          },
          `${scenarioName}: ${name}`,
        ).not.toThrow();
      }
    }

    prototype = Object.getPrototypeOf(prototype) as object | null;
  }
};

const readAndWriteEveryField = (entity: object): void => {
  const seen = new WeakSet<object>();
  const visit = (value: unknown): void => {
    if (value instanceof BaseField) {
      const current = value.readConfig();
      const queries = value.writeConfig(current as never);

      if (entity instanceof UsbModemEntity && value.writePath === entity.connect.writePath) {
        expect(queries).toEqual([{
          path: 'interface',
          data: {connect: {no: false}, name: entity.name},
          extractData: false,
        }]);
      } else {
        expect(queries).toEqual([]);
      }

      return;
    }

    if (!(value instanceof Capability) || seen.has(value)) {
      return;
    }

    seen.add(value);
    Object.values(value).forEach(visit);
  };

  Object.values(entity).forEach(visit);
};

const expectBridgeResolutionAndStatus = (fixtureRuntime: DeviceProfile): void => {
  const disconnectedBridge = createEntityModel({runtime: () => fixtureRuntime})
    .fromResponses({
      show: {Bridge1: {id: 'Bridge1', type: 'Bridge', connected: 'no'}},
      sc: {},
    })
    .get('Bridge1');

  expect(disconnectedBridge?.getStatus().status).toBe(ENTITY_STATUS.UNKNOWN);

  const allTypes = loadScenario('all-types');
  const plainBridge = scenarioModel('all-types', allTypes.runtime)
    .fromResponses(allTypes.responses)
    .get('Bridge1');

  expect(plainBridge).toBeInstanceOf(BridgeEntity);
  expect(plainBridge).not.toBeInstanceOf(SegmentEntity);
};

const expectPluginFacingCapabilities = (): void => {
  const ethernet = loadScenario('ethernet');
  const ethernetCollection = scenarioModel('ethernet', ethernet.runtime).fromResponses(ethernet.responses);
  const vlan = ethernetCollection.get('GigabitEthernet0/Vlan1');
  const ipoe = ethernetCollection.get('GigabitEthernet1');

  if (!(vlan instanceof VlanEntity)) {
    throw new Error('Ethernet fixture is missing VLAN entity');
  }

  if (!(ipoe instanceof IpoeEntity)) {
    throw new Error('Ethernet fixture is missing IPoE entity');
  }

  expect(vlan.ip.dns.readConfig()).toEqual([
    {'name-server': '203.0.113.53', 'port': ''},
    {'name-server': '198.51.100.53', 'port': ''},
  ]);
  expect(ipoe.ipoe.readConfig().inet.ports).toEqual(['0']);
  expect(ipoe.getInetPort()?.name).toBe('GigabitEthernet1/0');

  const wanPort = ethernetCollection.get('GigabitEthernet1/0');
  const otherPort = ethernetCollection.get('GigabitEthernet1/1');

  if (!(wanPort instanceof PortEntity) || !(otherPort instanceof PortEntity)) {
    throw new Error('Ethernet fixture is missing role-test ports');
  }

  expect(wanPort.roles.getRoles()).toEqual(['inet']);
  expect(wanPort.roles.getRoleOwner()?.name).toBe('GigabitEthernet1');
  expect(wanPort.isWanPort()).toBe(true);
  expect(wanPort.label).toBe('0');
  expect(wanPort.switchId).toBe('GigabitEthernet1');
  expect(otherPort.roles.getRoles()).toEqual([]);

  const wireless = loadScenario('wireless');
  const wirelessCollection = scenarioModel('wireless', wireless.runtime).fromResponses(wireless.responses);
  const segment = wirelessCollection.get('Bridge0');
  const accessPoint = wirelessCollection.get('WifiMaster0/AccessPoint0');
  const station = wirelessCollection.get('WifiMaster0/WifiStation0');

  if (!(segment instanceof SegmentEntity)) {
    throw new Error('Wireless fixture is missing segment entity');
  }

  if (!(accessPoint instanceof AccessPointEntity)) {
    throw new Error('Wireless fixture is missing access point entity');
  }

  if (!(station instanceof WifiStationEntity)) {
    throw new Error('Wireless fixture is missing Wi-Fi station entity');
  }

  expect(has(segment, Include)).toBe(true);
  expect(has(segment, Ipv4)).toBe(true);
  expect(segment.ip.getCurrentAddress()).toBe('192.0.2.10');
  expect(segment.getCurrentUptime()).toBe(1234);
  expect(segment.index).toBeNull();
  expect(segment.isLinkUp()).toBe(true);
  expect(segment.isUp()).toBe(true);

  expectBridgeResolutionAndStatus(wireless.runtime);

  expect(has(accessPoint, Wifi)).toBe(true);
  expect(accessPoint.wifi.psk.readConfig()).toBe('REDACTED');
  expect(has(station, Isp)).toBe(true);
};

const createAllTypesCollection = () => {
  const fixture = loadScenario('all-types');
  const model = scenarioModel('all-types', fixture.runtime);

  return {fixture, model, collection: model.fromResponses(fixture.responses)};
};

const expectAllTypesDslConfiguration = (): void => {
  const {model, collection} = createAllTypesCollection();
  const dsl = collection.get('Dsl0');
  const usbDsl = collection.get('UsbDsl0');

  expect(model.context.isDslDevice()).toBe(true);

  if (!(dsl instanceof DslEntity) || !(usbDsl instanceof DslEntity)) {
    throw new Error('All-types fixture is missing DSL entities');
  }

  expect(dsl.type).toBe('Dsl');
  expect(usbDsl.type).toBe('UsbDsl');

  const inetIpvc = dsl.dsl.getInetIpvc();

  if (!(inetIpvc instanceof IpvcEntity)) {
    throw new Error('All-types fixture is missing the inet IPVC');
  }

  expect(inetIpvc.name).toBe('Dsl0/Ipvc0');
  expect(inetIpvc.ipvc.readConfig()).toEqual({
    role: 'inet',
    vpi: '8',
    vci: '35',
    encapsulation: 'llc',
    vlan: '0',
    ports: ['Dsl0/Pvc0'],
    vlanOverPvc: false,
  });

  const iptvIpvc = collection.get('Dsl0/Ipvc1');

  if (!(iptvIpvc instanceof IpvcEntity)) {
    throw new Error('All-types fixture is missing the IPTV IPVC');
  }

  expect(iptvIpvc.ipvc.readConfig()).toEqual({
    role: 'iptv',
    vpi: '8',
    vci: '36',
    encapsulation: 'llc',
    vlan: '0',
    ports: [''],
    vlanOverPvc: false,
  });
};

const expectAllTypesInterlayerAndTraits = (): void => {
  const {collection} = createAllTypesCollection();
  const ipoe = collection.get('GigabitEthernet1');

  if (!(ipoe instanceof IpoeEntity)) {
    throw new Error('All-types fixture is missing IPoE entity');
  }

  expect(ipoe.ipoe.readConfig().inet.ports).toEqual(['0']);
  expect(collection.get('Bridge0')).toBeInstanceOf(SegmentEntity);

  for (
    const id of [
      'GigabitEthernet0/MapT0',
      'GigabitEthernet0/DsLite0',
      'GigabitEthernet0/Clat0',
    ]
  ) {
    expect(collection.get(id)?.hasTrait('Ip46')).toBe(true);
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
  it('builds compact fixtures from frozen replies and reads and writes every field', () => {
    for (const scenarioName of FIXTURE_SCENARIOS) {
      const {responses, runtime: fixtureRuntime} = loadScenario(scenarioName);
      const model = scenarioModel(scenarioName, fixtureRuntime);

      freezeRecursively(responses);

      const fromResponses = model.fromResponses(responses);

      expect(fromResponses.entities.length, `${scenarioName}: fromResponses`).toBeGreaterThan(0);

      fromResponses.entities.forEach((entity) => {
        expectPublicGettersNotToThrow(entity, scenarioName);
        readAndWriteEveryField(entity);
      });

      const results: SnapshotResults = {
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

  it('resolves fixture entities with their plugin-facing capabilities', () => {
    expectPluginFacingCapabilities();
  });

  it('resolves every concrete entity class from the all-types fixture', () => {
    const {fixture, collection} = createAllTypesCollection();
    const classNames = [...new Set(collection.entities.map((entity) => entity.constructor.name))].sort();

    expect(classNames).toEqual(ALL_TYPE_CLASS_NAMES);

    const showDtos = Object.values(fixture.responses.show) as Array<{id?: unknown; type?: unknown}>;
    const showIds = showDtos.map((show) => show.id);

    expect(collection.entities.map((entity) => entity.name).sort())
      .toEqual(showIds.sort());
    expect(showDtos.every((show) => typeof show.id === 'string' && typeof show.type === 'string')).toBe(true);
  });

  it('reads the retained DSL, IPoE, segment and IP46 data in all-types', () => {
    expectAllTypesDslConfiguration();
    expectAllTypesInterlayerAndTraits();
  });
});

describe('EntityModel identifiers and status', () => {
  it('reads and writes rename using the saved rename path', () => {
    const bridge = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {Bridge1: {id: 'Bridge1', type: 'Bridge'}},
        sc: {Bridge1: {rename: 'Saved name'}},
      })
      .get('Bridge1');

    if (!bridge) {
      throw new Error('Inline fixture is missing Bridge1');
    }

    expect(bridge.rename.readConfig()).toBe('Saved name');
    expect(bridge.rename.writeConfig('New name')).toEqual([{
      path: 'interface',
      data: {rename: 'New name', name: 'Bridge1'},
      extractData: false,
    }]);
    expect(bridge.rename.writeConfig('')).toEqual([{
      path: 'interface',
      data: {rename: {no: true}, name: 'Bridge1'},
      extractData: false,
    }]);
    expect(bridge.rename.writeConfig('Saved name')).toEqual([]);
  });

  it('reads an index from live reply and returns null when missing', () => {
    const collection = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {
          Bridge1: {id: 'Bridge1', type: 'Bridge', index: 12},
          Bridge2: {id: 'Bridge2', type: 'Bridge'},
        },
        sc: {},
      });

    expect(collection.get('Bridge1')?.index).toBe(12);
    expect(collection.get('Bridge2')?.index).toBeNull();
  });

  it.each([
    ['numeric text', '5', 5],
    ['empty text', '', null],
    ['wrong type', {value: 5}, null],
    ['zero', 0, 0],
  ])('normalizes index from live reply (%s)', (_name, index, expected) => {
    const collection = createEntityModel({runtime: () => runtime}).fromResponses({
      show: {Bridge0: {id: 'Bridge0', type: 'Bridge', index}},
      sc: {},
    });

    expect(collection.get('Bridge0')?.index).toBe(expected);
  });

  it('reads link and up as separate live answers', () => {
    const collection = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {
          Bridge1: {id: 'Bridge1', type: 'Bridge', link: 'down', state: 'up'},
          Bridge2: {id: 'Bridge2', type: 'Bridge', link: 'up', state: 'down'},
        },
        sc: {},
      });
    const upWithoutLink = collection.get('Bridge1');
    const notUp = collection.get('Bridge2');

    expect(upWithoutLink?.isLinkUp()).toBe(false);
    expect(upWithoutLink?.isUp()).toBe(true);
    expect(notUp?.isUp()).toBe(false);
  });
});

describe('DSL and segment state', () => {
  it.each([
    {name: 'line up', show: {line: 'up'}, expected: true},
    {name: 'line down', show: {line: 'down'}, expected: false},
    {name: 'line missing', show: {}, expected: false},
    {name: 'no-carrier above zero', show: {'line': 'up', 'no-carrier': 1}, expected: false},
  ])('reads DSL cable state for $name', ({show, expected}) => {
    const dsl = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {Dsl0: {id: 'Dsl0', type: 'Dsl', ...show}},
        sc: {},
      })
      .get('Dsl0');

    if (!(dsl instanceof DslEntity)) {
      throw new Error('Inline fixture is missing Dsl0');
    }

    expect(dsl.isCablePlugged()).toBe(expected);
  });

  it('recognizes a home segment by saved rename', () => {
    const segment = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {Bridge1: {id: 'Bridge1', type: 'Bridge'}},
        sc: {Bridge1: {iseg: {}, rename: 'Bridge0'}},
      })
      .get('Bridge1');

    if (!(segment instanceof SegmentEntity)) {
      throw new Error('Inline fixture is missing renamed segment Bridge1');
    }

    expect(segment.isHomeSegment()).toBe(true);
  });
});

describe('CommonEntity Isp capability', () => {
  it('adds Isp only when the reply has the Ip trait', () => {
    const collection = createEntityModel({runtime: () => runtime})
      .fromResponses({
        show: {
          SomeFuture0: {id: 'SomeFuture0', type: 'SomeFutureType'},
          SomeFutureIp0: {id: 'SomeFutureIp0', type: 'SomeFutureType', traits: ['Ip']},
        },
        sc: {},
      });
    const nonIp = collection.get('SomeFuture0');
    const ip = collection.get('SomeFutureIp0');

    if (!(nonIp instanceof CommonEntity) || !(ip instanceof CommonEntity)) {
      throw new Error('Inline fixture is missing CommonEntity instances');
    }

    expect(has(nonIp, Isp)).toBe(false);
    expect(nonIp.isp).toBeUndefined();
    expect(has(ip, Isp)).toBe(true);
  });

  it('reads ip global of an unmodelled WAN', () => {
    const fixture = loadScenario('status-details');
    const entity = scenarioModel('status-details', fixture.runtime)
      .fromResponses(fixture.responses)
      .get('MwsMobile10');

    if (!entity || !has(entity, Isp)) {
      throw new Error('Status-details fixture is missing Isp on MwsMobile10');
    }

    expect(entity.isp.global.readConfig()).toEqual({isEnabled: true, order: 2});
    expect(entity.isp.getCurrentPriority()).toBe(350);
    expect(entity.isp.isDefaultGateway()).toBe(false);
  });

  it('enables ip global on an unmodelled interface', () => {
    const fixture = loadScenario('status-details');
    const entity = scenarioModel('status-details', fixture.runtime)
      .fromResponses(fixture.responses)
      .get('MwsMobile10');

    if (!entity || !has(entity, Isp)) {
      throw new Error('Status-details fixture is missing Isp on MwsMobile10');
    }

    expect(entity.isp.global.writeConfig({isEnabled: true, order: -1})).toEqual([{
      path: 'interface',
      data: {ip: {global: {auto: true}}, name: 'MwsMobile10'},
      extractData: false,
    }]);
  });
});

const reportedStateResponses = {
  show: {
    Bridge0: {id: 'Bridge0', type: 'Bridge', group: 'Home', address: '192.0.2.1', conflict: {interface: 'WifiMaster0'}},
    WifiMaster0: {id: 'WifiMaster0', type: 'WifiMaster'},
    UsbLte0: {
      id: 'UsbLte0',
      type: 'UsbLte',
      imei: 'test-imei',
      product: 'test-modem',
      mobile: '4G',
      apn: 'test-apn',
      operator: 'test-operator',
      sim: 'READY',
      phone: 'test-phone',
      plugged: 'no',
    },
    UsbLte1: {id: 'UsbLte1', type: 'UsbLte', embedded: true, plugged: 'no'},
    Yota0: {'id': 'Yota0', 'type': 'Yota', 'web-address': 'test-web'},
    Dsl0: {id: 'Dsl0', type: 'Dsl', opmode: 'test-opmode'},
    Clat0: {id: 'Clat0', type: 'Clat', clat: {'ipv6-address': '2001:db8::1', 'ipv6-remote-prefix': '2001:db8::2'}},
    DsLite0: {
      'id': 'DsLite0',
      'type': 'DsLite',
      'tunnel-local-source': '2001:db8::3',
      'tunnel-remote-destination': '2001:db8::4',
    },
    MapT0: {'id': 'MapT0', 'type': 'MapT', 'map-t': {'ipv6-address': '2001:db8::5', 'rules': [{dmr: '2001:db8::6'}]}},
  },
  sc: {
    Bridge0: {ip: {address: {address: '192.0.2.1', mask: '255.255.255.0'}}},
    UsbLte0: {mobile: {roaming: true}},
  },
};

describe('reported live state', () => {
  it('returns the reported values, each from its own key', () => {
    const collection = createEntityModel({runtime: () => runtime}).fromResponses(reportedStateResponses);
    const bridge = collection.get('Bridge0') as BridgeEntity;
    const lte = collection.get('UsbLte0') as UsbLteEntity;
    const tunnels = ['Clat0', 'DsLite0', 'MapT0'].map((name) => collection.get(name) as ClatEntity);

    expect(bridge.getCurrentGroup()).toBe('Home');
    expect(bridge.ip.getCurrentSubnet()).toBeNull();
    expect(bridge.ip.getConflictEntity()).toBeNull();
    expect(lte.mobile.getCurrentImei()).toBe('test-imei');
    expect(lte.mobile.getCurrentModemName()).toBe('test-modem');
    expect(lte.mobile.getCurrentStandard()).toBe('4G');
    expect(lte.mobile.getCurrentApn()).toBe('test-apn');
    expect(lte.mobile.getCurrentOperatorName()).toBe('test-operator');
    expect(lte.mobile.getCurrentSimState()).toBe('READY');
    expect(lte.mobile.getCurrentPhone()).toBe('test-phone');
    expect(lte.mobile.isPlugged()).toBe(false);
    expect(lte.roaming.readConfig()).toBe(true);
    expect((collection.get('UsbLte1') as UsbLteEntity).mobile.isPlugged()).toBe(true);
    expect((collection.get('Yota0') as YotaEntity).getCurrentWebAddress()).toBe('test-web');
    expect((collection.get('Dsl0') as DslEntity).getCurrentOpmode()).toBe('test-opmode');
    expect(tunnels.map((tunnel) => [tunnel.getCurrentSource(), tunnel.getCurrentDestination()])).toEqual([
      ['2001:db8::1', '2001:db8::2'],
      ['2001:db8::3', '2001:db8::4'],
      ['2001:db8::5', '2001:db8::6'],
    ]);
  });
});

describe('IPv4 live mask', () => {
  it('uses the live mask for prefix length even when address is missing', () => {
    const collection = createEntityModel({runtime: () => runtime}).fromResponses({
      show: {Bridge0: {id: 'Bridge0', type: 'Bridge', mask: '255.255.0.0'}},
      sc: {Bridge0: {ip: {address: {address: '198.51.100.1', mask: '255.255.255.0'}}}},
    });
    const bridge = collection.get('Bridge0');

    if (!(bridge instanceof BridgeEntity)) {
      throw new Error('Inline fixture is missing Bridge0');
    }

    expect(bridge.ip.getCurrentSubnet()).toBeNull();
    expect(bridge.ip.getCurrentPrefixLength()).toBe(16);
  });

  it.each([
    ['N/A', null],
    ['24', null],
    ['255.255.255.0', '192.0.2.1/24'],
  ])('validates live IPv4 mask shape (%s)', (mask, expectedSubnet) => {
    const collection = createEntityModel({runtime: () => runtime}).fromResponses({
      show: {Bridge0: {id: 'Bridge0', type: 'Bridge', address: '192.0.2.1', mask}},
      sc: {},
    });
    const bridge = collection.get('Bridge0');

    if (!(bridge instanceof BridgeEntity)) {
      throw new Error('Inline fixture is missing Bridge0');
    }

    expect(bridge.ip.getCurrentSubnet()).toBe(expectedSubnet);
    expect(bridge.ip.getCurrentPrefixLength()).toBe(expectedSubnet === null ? null : 24);
  });
});

describe('live state missing values', () => {
  it('uses null for missing text, keeps zero, and reads only live IPv4 state', () => {
    const collection = createLiveStateCollection();
    const bridge = collection.get('Bridge0');
    const otherBridge = collection.get('Bridge1');

    if (!(bridge instanceof BridgeEntity) || !(otherBridge instanceof BridgeEntity)) {
      throw new Error('Inline fixture is missing bridge entities');
    }

    expect(bridge.getCurrentGroup()).toBeNull();
    expect(bridge.getCurrentUptime()).toBe(0);
    expect(bridge.getCurrentMac()).toBeNull();
    expect(bridge.getCurrentUsedBy()).toEqual(['Bridge1']);
    expect(bridge.ip.getCurrentAddress()).toBeNull();
    expect(bridge.ip.getCurrentMask()).toBeNull();
    expect(bridge.ip.getCurrentSubnet()).toBeNull();
    expect(bridge.ip.getCurrentPrefixLength()).toBeNull();
    expect(bridge.ip.getConflictEntity()).toBeNull();
    expect(otherBridge.ip.getCurrentSubnet()).toBe('192.0.2.2/24');
    expect(otherBridge.ip.getCurrentPrefixLength()).toBe(24);
    expect(otherBridge.isp.getCurrentPriority()).toBe(0);
    expect(otherBridge.ip.getConflictEntity()).toBe(bridge);
    expect(bridge.isp.getCurrentPriority()).toBeNull();
    expect(otherBridge.getCurrentMac()).toBeNull();
    expect(otherBridge.getCurrentUptime()).toBeNull();
    expect(otherBridge.getCurrentGroup()).toBeNull();
    expect(otherBridge.getCurrentUsedBy()).toEqual([]);
  });

  it('uses null for missing mobile, tunnel, DSL and web state', () => {
    const collection = createLiveStateCollection();
    const mobile = collection.get('UsbLte0');
    const clat = collection.get('Clat0');
    const dsl = collection.get('Dsl0');
    const yota = collection.get('Yota0');

    if (!(mobile instanceof UsbLteEntity) || !(clat instanceof ClatEntity) || !(dsl instanceof DslEntity)) {
      throw new Error('Inline fixture is missing live-state entities');
    }

    if (!(yota instanceof YotaEntity)) {
      throw new Error('Inline fixture is missing Yota0');
    }

    expect(mobile.mobile.getCurrentImei()).toBeNull();
    expect(mobile.mobile.getCurrentModemName()).toBeNull();
    expect(mobile.mobile.getCurrentStandard()).toBeNull();
    expect(mobile.mobile.getCurrentApn()).toBeNull();
    expect(mobile.mobile.getCurrentOperatorName()).toBeNull();
    expect(mobile.mobile.getCurrentSignalLevel()).toBe(0);
    expect(mobile.mobile.getCurrentSimState()).toBeNull();
    expect(mobile.mobile.getCurrentPinAttempts()).toBe(0);
    expect(mobile.mobile.getCurrentPhone()).toBeNull();
    expect(mobile.mobile.isPlugged()).toBe(true);

    expect(clat.getCurrentSource()).toBeNull();
    expect(clat.getCurrentDestination()).toBeNull();
    expect(dsl.getCurrentOpmode()).toBeNull();
    expect(yota.getCurrentWebAddress()).toBeNull();
  });
});

describe('malformed live state', () => {
  it('returns null for malformed numeric and text state instead of NaN or stringifying it', () => {
    const collection = createEntityModel({runtime: () => runtime}).fromResponses({
      show: {
        Bridge0: {id: 'Bridge0', type: 'Bridge', uptime: '1 000', group: {name: 'group'}, usedby: 'Bridge1'},
        UsbLte0: {'id': 'UsbLte0', 'type': 'UsbLte', 'signal-level': 'not-a-number', 'pin-attempts': false},
        WifiMaster0: {id: 'WifiMaster0', type: 'WifiMaster', dfs: {cac: 'N/A'}},
        WifiMaster1: {id: 'WifiMaster1', type: 'WifiMaster', dfs: {cac: ' '}},
        WifiMaster2: {id: 'WifiMaster2', type: 'WifiMaster', dfs: {cac: false}},
      },
      sc: {},
    });
    const bridge = collection.get('Bridge0');
    const mobile = collection.get('UsbLte0');

    if (!(bridge instanceof BridgeEntity) || !(mobile instanceof UsbLteEntity)) {
      throw new Error('Inline fixture is missing malformed-value entities');
    }

    expect(bridge.getCurrentUptime()).toBeNull();
    expect(bridge.getCurrentGroup()).toBeNull();
    expect(bridge.getCurrentUsedBy()).toEqual([]);
    expect(mobile.mobile.getCurrentSignalLevel()).toBeNull();
    expect(mobile.mobile.getCurrentImei()).toBeNull();
    expect(mobile.mobile.getCurrentStandard()).toBeNull();
    expect(mobile.mobile.getCurrentApn()).toBeNull();
    expect(mobile.mobile.getCurrentOperatorName()).toBeNull();
    expect(mobile.mobile.getCurrentSimState()).toBeNull();
    expect(mobile.mobile.getCurrentPinAttempts()).toBeNull();
    expect(mobile.mobile.getCurrentPhone()).toBeNull();
    expect(mobile.mobile.isPlugged()).toBe(true);
    expect(['WifiMaster0', 'WifiMaster1', 'WifiMaster2'].map((name) => {
      const wifiMaster = collection.get(name);

      return wifiMaster instanceof WifiMasterEntity ? wifiMaster.getCurrentRemainingDfsCheckDuration() : undefined;
    })).toEqual([null, null, null]);
  });
});

describe('CommonEntity Isp requirements', () => {
  it('requires router mode for ip global', () => {
    const fixture = loadScenario('status-details');
    const testRuntime: DeviceProfile = {...fixture.runtime};
    const entity = scenarioModel('status-details', testRuntime)
      .fromResponses(fixture.responses)
      .get('MwsMobile10');

    if (!entity || !has(entity, Isp)) {
      throw new Error('Status-details fixture is missing Isp on MwsMobile10');
    }

    expect(entity.isp.global.isAvailable()).toBe(true);

    testRuntime.mode = 'client';

    expect(entity.isp.global.isAvailable()).toBe(false);
    expect(entity.isp.global.writeConfig({isEnabled: true, order: -1})).toEqual([]);
  });

  it('keeps standby available only in router mode', () => {
    const fixture = loadScenario('status-details');
    const testRuntime: DeviceProfile = {...fixture.runtime};
    const entity = scenarioModel('status-details', testRuntime)
      .fromResponses(fixture.responses)
      .get('MwsMobile10');

    if (!entity || !has(entity, Isp)) {
      throw new Error('Status-details fixture is missing Isp on MwsMobile10');
    }

    expect(entity.isp.standby.isAvailable()).toBe(true);

    testRuntime.mode = 'client';

    expect(entity.isp.standby.isAvailable()).toBe(false);
    expect(entity.isp.standby.writeConfig({isEnabled: true, timeout: 600})).toEqual([]);
  });
});
