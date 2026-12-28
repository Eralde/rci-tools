import {describe, expect, it, vi} from 'vitest';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import type {AccessPointEntity} from '../entity/wifi/access-point.entity';
import type {IpoeEntity} from '../entity/ethernet/ipoe.entity';
import type {SegmentEntity} from '../entity/segment/segment.entity';
import type {VlanEntity} from '../entity/ethernet/vlan.entity';
import {AuthField} from './auth.field';
import {Ipv6AddressField} from './ipv6/ipv6.address.field';
import {Ipv6PrefixField} from './ipv6/ipv6.prefix.field';
import {Ipv4AddressField} from './ip/ip.address.field';
import {IpGlobalField} from './ip/ip.global.field';
import {AdjustMssField} from './ip/adjust-mss.field';
import {StandbyField} from './standby.field';
import {ApnField} from './mobile/apn.field';
import {ConnectField} from './mobile/connect.field';
import {DslIspProfileField} from './dsl/dsl-isp-profile.field';
import {IpoeField} from './ipoe/ipoe.field';
import {ObjectField} from './basic/object.field';
import {NumberField} from './basic/number.field';
import {StringField} from './basic/string.field';
import {OpmodeField} from './dsl/opmode.field';
import {WrappedStringField} from './basic/wrapped.string.field';
import {loadScenario, scenarioModel} from '../__fixtures__/loader';
import {IsegField} from './iseg/iseg.field';
import {CompositeField} from './_composite.field';
import {unavailable} from './requirements';

const model = scenarioModel('ethernet');
const wifiModel = scenarioModel('wireless');

const makeEntity = (
  sc: Record<string, unknown> = {},
  ipoe: Record<string, string> = {},
  hasEthernetIp: boolean = true,
): {
  entity: EntityCore;
  logger: {
    info: ReturnType<typeof vi.fn>;
    warning: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
} => {
  const logger = {info: vi.fn(), warning: vi.fn(), error: vi.fn()};
  const entity = {
    name: 'Test0',
    type: 'Vlan',
    dto: {sc, show: {}},
    collection: {ipoe: [{id: 'Test0', ...ipoe}], ipvc: []},
    ctx: {
      logger,
      hasFeature: () => true,
      isComponentInstalled: () => true,
      isInRouterMode: () => true,
      isDslDevice: () => false,
      getParentDslInterface: () => 'Dsl0',
    },
    isDraft: false,
    deviceEntities: [],
    hasTrait: () => hasEthernetIp,
  } as unknown as EntityCore;

  return {entity, logger};
};

const interfaceQuery = (data: Record<string, unknown>, name: string = 'Test0'): RciQuery[] => [{
  path: 'interface',
  data: {...data, name},
  extractData: false,
}];

class TestCompositeField extends CompositeField<{value: string}> {
  protected override readonly requiredMembers = ['value'] as const;

  constructor(entity: EntityCore) {
    super(entity, 'test');
  }

  public getDefaultValue(): {value: string} {
    return {value: ''};
  }
}

const compositeCases: Array<[string, () => {patch: RciQuery[]; roundTrip: RciQuery[]; expected: RciQuery[]}]> = [
  ['ip.address', () => {
    const {entity} = makeEntity({ip: {address: {address: '192.0.2.2', mask: '255.255.255.128'}}});
    const field = new Ipv4AddressField(entity);

    return {
      patch: field.patchConfig({dhcp: true}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({ip: {address: {dhcp: true, address: '192.0.2.2', mask: '255.255.255.128'}}}),
    };
  }],
  ['isp.global', () => {
    const {entity} = makeEntity({ip: {global: {order: 2}}});
    const field = new IpGlobalField(entity);

    return {
      patch: field.patchConfig({order: 3}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({ip: {global: {enabled: true, order: 3}}}),
    };
  }],
  ['isp.standby', () => {
    const {entity} = makeEntity({standby: {enable: true, timeout: {seconds: 30}}});
    const field = new StandbyField(entity);

    return {
      patch: field.patchConfig({timeout: 60}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({standby: {enable: true, timeout: {seconds: 60}}}),
    };
  }],
  ['auth', () => {
    const {entity} = makeEntity({authentication: {pap: true, chap: false, identity: 'user', password: 'old'}});
    const field = new AuthField(entity);

    return {
      patch: field.patchConfig({password: 'new'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({
        authentication: {
          'pap': true,
          'chap': false,
          'mschap': false,
          'mschap-v2': false,
          'identity': 'user',
          'password': 'new',
        },
      }),
    };
  }],
  ['mobile.apn', () => {
    const {entity} = makeEntity({mobile: {apn: {apn: 'old', comment: 'carrier'}}});
    const field = new ApnField(entity);

    return {
      patch: field.patchConfig({apn: 'new'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({mobile: {apn: {apn: 'new', comment: 'carrier'}}}),
    };
  }],
  ['ispProfile', () => {
    const {entity} = makeEntity({dsl: {'isp-profile': {country: 'XX', profile: 'old'}}});
    const field = new DslIspProfileField(entity);

    return {
      patch: field.patchConfig({country: 'YY'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({dsl: {'isp-profile': {country: 'YY', profile: 'old'}}}),
    };
  }],
  ['operatingMode', () => {
    const {entity} = makeEntity({'operating-mode': {mode: 'adsl2+', annex: 'a'}});
    const field = new OpmodeField(entity);

    return {
      patch: field.patchConfig({annex: 'b'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({'operating-mode': {mode: 'adsl2+', annex: 'b'}}),
    };
  }],
  ['ipoe', () => {
    const {entity} = makeEntity(
      {},
      {
        'inet-port': 'wan',
        'inet-vlan': '10',
        'iptv-port': 'tv',
        'iptv-vlan': '20',
        'voip-port': 'phone',
        'voip-vlan': '30',
      },
    );
    const field = new IpoeField(entity as IpoeEntity);

    return {
      patch: field.patchConfig({iptv: {ports: ['new-tv'], vlans: [21]}}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({ipoe: {
        'inet-port': 'wan',
        'inet-vlan': '10',
        'iptv-port': 'new-tv',
        'iptv-vlan': '21',
        'voip-port': 'phone',
        'voip-vlan': '30',
      }}),
    };
  }],
  ['iseg', () => {
    const fixture = loadScenario('all-types');
    const sc = {
      ...fixture.responses.sc,
      Bridge0: {iseg: {'vlan': '10', 'port': 'p1,p2', 'vlan-port': 'p2', 'include': 'Bridge1'}},
    };
    const segment = scenarioModel('all-types', fixture.runtime)
      .fromResponses({show: fixture.responses.show, sc})
      .get('Bridge0') as SegmentEntity;
    const field = segment.iseg;

    return {
      patch: field.patchConfig({vlan: '20'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery(
        {iseg: {'vlan': '20', 'port': 'p1,p2', 'vlan-port': 'p2', 'include': 'Bridge1'}},
        'Bridge0',
      ),
    };
  }],
  ['ObjectField', () => {
    const {entity} = makeEntity({test: {object: {one: 'old', two: 'kept'}}});
    const field = new ObjectField(entity, 'test.object');

    return {
      patch: field.patchConfig({one: 'new'}),
      roundTrip: field.writeConfig(field.readConfig()),
      expected: interfaceQuery({test: {object: {one: 'new', two: 'kept'}}}),
    };
  }],
];

describe('CompositeField', () => {
  it.each(compositeCases)('%s patch keeps other members and whole read is a no-op', (_name, run) => {
    const result = run();

    expect(result.patch).toEqual(result.expected);
    expect(result.roundTrip).toEqual([]);
  });
});

describe('CompositeField validation', () => {
  it('ignores undefined and null patch members', () => {
    const {entity} = makeEntity({ip: {address: {address: '192.0.2.2', mask: '255.255.255.128', dhcp: false}}});
    const field = new Ipv4AddressField(entity);

    expect(field.patchConfig({address: undefined} as never)).toEqual([]);
    expect(field.patchConfig({mask: null} as never)).toEqual([]);
  });

  it('rejects a missing required write member and drops unknown keys', () => {
    const {entity, logger} = makeEntity();
    const field = new Ipv4AddressField(entity);

    expect(field.writeConfig({address: '192.0.2.2', mask: '255.255.255.0'} as never)).toEqual([]);
    expect(field.writeConfig({address: '192.0.2.2', mask: '255.255.255.0', dhcp: null} as never)).toEqual([]);
    expect(logger.warning).toHaveBeenCalledWith(
      'Test0, Ipv4AddressField: writeConfig() needs dhcp; no queries returned',
    );

    const unknownField = new TestCompositeField(entity);

    expect(unknownField.writeConfig({value: 'new', unknown: true} as never)).toEqual(
      interfaceQuery({test: {value: 'new'}}),
    );
    expect(logger.warning).toHaveBeenCalledWith(
      'Test0, TestCompositeField: unknown members are left out: unknown',
    );
  });

  it('handles null writeConfig() and patchConfig() of ip.address without throwing', () => {
    const {entity, logger} = makeEntity();
    const field = new Ipv4AddressField(entity);

    expect(field.writeConfig(null as never)).toEqual([]);
    expect(field.patchConfig(null as never)).toEqual([]);
    expect(logger.warning).toHaveBeenCalledWith(
      'Test0, Ipv4AddressField: writeConfig() needs address, mask, dhcp; no queries returned',
    );
  });
});

describe('CompositeField domain edge cases', () => {
  it('does not clear an incomplete saved login when patching it', () => {
    const {entity, logger} = makeEntity();
    const field = new AuthField(entity);

    expect(field.patchConfig({password: 'new'})).toEqual([]);
    expect(logger.warning).toHaveBeenCalledWith(expect.stringContaining('needs both identity and password'));
  });

  it('reads only enabled auth flags and compares type order without a write', () => {
    const {entity} = makeEntity({
      authentication: {pap: false, chap: true, identity: 'user', password: 'saved'},
    });
    const field = new AuthField(entity);

    expect(field.readConfig().types).toEqual(['chap']);

    const reordered = new AuthField(
      makeEntity({
        authentication: {pap: true, chap: true, identity: 'user', password: 'saved'},
      }).entity,
    );

    expect(reordered.patchConfig({types: ['chap', 'pap']})).toEqual([]);
  });

  it('uses the default IPv4 mask when patching an address with no saved mask', () => {
    const {entity} = makeEntity();
    const field = new Ipv4AddressField(entity);

    expect(field.patchConfig({address: '192.0.2.2'})).toEqual(interfaceQuery({
      ip: {address: {dhcp: false, address: '192.0.2.2', mask: '255.255.255.0'}},
    }));
  });

  it('uses a single-host mask for a non-Ethernet interface with no saved mask', () => {
    const {entity} = makeEntity({}, {}, false);
    const field = new Ipv4AddressField(entity);

    expect(field.patchConfig({address: '192.0.2.2'})).toEqual(interfaceQuery({
      ip: {address: [{no: true}, {address: '192.0.2.2', mask: '255.255.255.255'}]},
    }));
  });

  it('leaves order alone while ip global is off', () => {
    const {entity} = makeEntity();
    const field = new IpGlobalField(entity);

    expect(field.readConfig()).toEqual({isEnabled: false, order: -1});
    expect(field.getDefaultValue()).toEqual(field.readConfig());
    expect(field.patchConfig({order: 5})).toEqual([]);
  });

  it('returns no query for an IPOE patch that contains an unwriteable VLAN range', () => {
    const {entity, logger} = makeEntity(
      {},
      {
        'inet-port': 'wan',
        'inet-vlan': '10,20-30',
        'iptv-port': 'tv',
        'iptv-vlan': '20',
        'voip-port': 'phone',
        'voip-vlan': '30',
      },
    );
    const field = new IpoeField(entity as IpoeEntity);

    expect(field.patchConfig({iptv: {ports: ['new-tv'], vlans: [21]}})).toEqual([]);
    expect(logger.warning).toHaveBeenCalledWith(expect.stringContaining('VLAN range the package cannot write'));
  });
});

describe('Ipv4AddressField on interfaces without EthernetIp', () => {
  const warning = 'Test0, Ipv4AddressField: dhcp needs the EthernetIp trait; no queries returned';

  it('keeps dhcp: true writes on an interface with EthernetIp', () => {
    const {entity, logger} = makeEntity({}, {}, true);
    const field = new Ipv4AddressField(entity);

    expect(field.writeConfig({address: '192.0.2.2', mask: '255.255.255.0', dhcp: true})).toEqual(interfaceQuery({
      ip: {address: {dhcp: true, address: '192.0.2.2', mask: '255.255.255.0'}},
    }));
    expect(field.writeConfig({address: '', mask: '', dhcp: true})).toEqual(interfaceQuery({
      ip: {address: {no: true, dhcp: true}},
    }));
    expect(logger.warning).not.toHaveBeenCalled();
  });

  it('refuses dhcp: true from patchConfig with and without an address', () => {
    const {entity, logger} = makeEntity(
      {ip: {address: {address: '192.0.2.2', mask: '255.255.255.255'}}},
      {},
      false,
    );
    const field = new Ipv4AddressField(entity);

    expect(field.patchConfig({dhcp: true})).toEqual([]);
    expect(field.patchConfig({address: '192.0.2.3', dhcp: true})).toEqual([]);
    expect(logger.warning).toHaveBeenCalledTimes(2);
    expect(logger.warning).toHaveBeenCalledWith(warning);
  });

  it('refuses dhcp: true from writeConfig with and without an address', () => {
    const {entity, logger} = makeEntity({}, {}, false);
    const field = new Ipv4AddressField(entity);

    expect(field.writeConfig({address: '192.0.2.2', mask: '255.255.255.255', dhcp: true})).toEqual([]);
    expect(field.writeConfig({address: '', mask: '', dhcp: true})).toEqual([]);
    expect(logger.warning).toHaveBeenCalledTimes(2);
    expect(logger.warning).toHaveBeenCalledWith(warning);
  });

  it('does not treat a saved dhcp key as a caller request', () => {
    const {entity, logger} = makeEntity(
      {ip: {address: {address: '192.0.2.2', mask: '255.255.255.255', dhcp: true}}},
      {},
      false,
    );
    const field = new Ipv4AddressField(entity);
    const expected = interfaceQuery({
      ip: {address: [{no: true}, {address: '192.0.2.3', mask: '255.255.255.255'}]},
    });

    expect(field.readConfig().dhcp).toBe(true);
    expect(field.patchConfig({address: '192.0.2.3'})).toEqual(expected);
    expect(field.writeConfig({address: '192.0.2.3', mask: '', dhcp: false})).toEqual(expected);
    expect(field.writeConfig(field.readConfig())).toEqual([]);
    expect(field.patchConfig({dhcp: true})).toEqual([]);
    expect(logger.warning).not.toHaveBeenCalled();

    expect(field.patchConfig({address: '192.0.2.3', dhcp: true})).toEqual([]);
    expect(logger.warning).toHaveBeenCalledWith(warning);
  });
});

describe('Ipv4AddressField tunnel writes without dhcp', () => {
  it('keeps dhcp: false and changes without dhcp working on a tunnel', () => {
    const {entity, logger} = makeEntity(
      {ip: {address: {address: '192.0.2.2', mask: '255.255.255.255', dhcp: false}}},
      {},
      false,
    );
    const field = new Ipv4AddressField(entity);
    const expected = interfaceQuery({
      ip: {address: [{no: true}, {address: '192.0.2.3', mask: '255.255.255.255'}]},
    });

    expect(field.patchConfig({address: '192.0.2.3'})).toEqual(expected);
    expect(field.patchConfig({address: '192.0.2.3', dhcp: false})).toEqual(expected);
    expect(field.writeConfig({address: '192.0.2.3', mask: '', dhcp: false})).toEqual(expected);
    expect(logger.warning).not.toHaveBeenCalled();
  });
});

describe('CompositeField required members', () => {
  it.each([
    ['isp.global', (entity: EntityCore) => new IpGlobalField(entity), {order: 5}],
    ['isp.standby', (entity: EntityCore) => new StandbyField(entity), {timeout: 60}],
    ['auth', (entity: EntityCore) => new AuthField(entity), {password: 'new'}],
    ['mobile.apn', (entity: EntityCore) => new ApnField(entity), {apn: 'new'}],
    ['ispProfile', (entity: EntityCore) => new DslIspProfileField(entity), {country: 'YY'}],
    ['operatingMode', (entity: EntityCore) => new OpmodeField(entity), {annex: 'b'}],
    ['ipoe', (entity: EntityCore) => new IpoeField(entity as IpoeEntity), {inet: {ports: ['new'], vlans: []}}],
    ['iseg', (entity: EntityCore) => new IsegField(entity as SegmentEntity), {vlan: '20'}],
  ])('%s returns no queries for a partial write', (_name, makeField, partial) => {
    const {entity, logger} = makeEntity({
      'ip': {global: {order: 2}},
      'standby': {enable: true, timeout: {seconds: 30}},
      'authentication': {pap: true, identity: 'user', password: 'old'},
      'mobile': {apn: {apn: 'old', comment: 'carrier'}},
      'dsl': {'isp-profile': {country: 'XX', profile: 'old'}},
      'operating-mode': {mode: 'adsl2+', annex: 'a'},
    });

    expect(makeField(entity).writeConfig(partial as never)).toEqual([]);
    expect(logger.warning).toHaveBeenCalledTimes(1);
  });

  it('operatingMode.writeConfig() works without annex', () => {
    const {entity} = makeEntity({'operating-mode': {mode: 'adsl2+', annex: 'a'}});

    expect(new OpmodeField(entity).writeConfig({mode: 'adsl'})).toEqual(
      interfaceQuery({'operating-mode': {mode: 'adsl'}}),
    );
  });

  it('patchConfig() returns no queries when the field is not available', () => {
    const {entity} = makeEntity({standby: {enable: true, timeout: {seconds: 30}}});

    Object.assign(entity.ctx, {isInRouterMode: () => false});

    expect(new StandbyField(entity).patchConfig({timeout: 60})).toEqual([]);
  });

  it('auth.patchConfig() writes a first login, every type, and a clear', () => {
    const login = {identity: 'user', password: 'new'};
    const flags = {'pap': true, 'chap': true, 'mschap': false, 'mschap-v2': false};

    expect(new AuthField(makeEntity().entity).patchConfig({...login, types: ['pap', 'chap']}))
      .toEqual(interfaceQuery({authentication: {...login, ...flags}}));

    const field = new AuthField(makeEntity({authentication: {...login, pap: true}}).entity);

    expect(field.patchConfig({identity: ''})[0]?.data).toMatchObject({authentication: {no: true}});
  });
});

describe('Single-field read repairs', () => {
  it('reads a missing standby timeout with defaults and can switch standby off', () => {
    const {entity} = makeEntity({standby: {enable: true}});
    const field = new StandbyField(entity);

    expect(field.writeConfig({...field.readConfig(), isEnabled: false})).toEqual(
      interfaceQuery({standby: {enable: false, timeout: {no: true}}}),
    );

    const missingEnable = new StandbyField(makeEntity({standby: {timeout: {seconds: 30}}}).entity);

    expect(missingEnable.readConfig()).toEqual({isEnabled: false, timeout: 30});
  });

  it('reads connect.no and skips a write of the saved value', () => {
    const {entity: disabledEntity} = makeEntity({connect: {no: true}});
    const {entity: enabledEntity} = makeEntity({connect: {no: false}});
    const disabledField = new ConnectField(disabledEntity);
    const enabledField = new ConnectField(enabledEntity);

    expect(disabledField.readConfig()).toBe(false);
    expect(enabledField.readConfig()).toBe(true);
    expect(disabledField.writeConfig(false)).toEqual([]);
    expect(enabledField.writeConfig(true)).toEqual([]);
    expect(disabledField.writeConfig(true)).toEqual(interfaceQuery({connect: {no: false}}));
    expect(enabledField.writeConfig(false)).toEqual(interfaceQuery({connect: {no: true}}));
  });

  it('reads a missing connect as enabled and skips writing it back', () => {
    const {entity} = makeEntity({});
    const field = new ConnectField(entity);

    expect(field.readConfig()).toBe(true);
    expect(field.writeConfig(true)).toEqual([]);
    expect(field.writeConfig(false)).toEqual(interfaceQuery({connect: {no: true}}));
  });

  it('reads plain IPv6 addresses without stringifying a missing block', () => {
    const {entity} = makeEntity({ipv6: {address: [{address: '2001:db8::1'}]}});

    expect(new Ipv6AddressField(entity).getAll()).toEqual(['2001:db8::1']);
    expect(Ipv6AddressField.ipv6AddressItemToStr({block: '', address: '2001:db8::1'} as never)).toBe('2001:db8::1');
  });

  it('returns no APN update when no APN is configured', () => {
    const {entity} = makeEntity();

    expect(new ApnField(entity).patchConfig({comment: 'carrier'})).toEqual([]);
  });

  it('reads saved null strings as their defaults', () => {
    const {entity} = makeEntity({description: null, mobile: {operator: {plmn: null}}});

    expect(new StringField(entity, 'description').readConfig()).toBe('');
    expect(new WrappedStringField(entity, 'mobile.operator', 'plmn').readConfig()).toBe('');
  });

  it('uses false as the unsaved adjustMss value', () => {
    const {entity} = makeEntity();
    const field = new AdjustMssField(entity);

    expect(field.getDefaultValue()).toBe(false);
    expect(field.readConfig()).toBe(false);
    expect(field.writeConfig(true)).toEqual(interfaceQuery({ip: {tcp: {'adjust-mss': {pmtu: true}}}}));
  });
});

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
    const original = vlan.ip.dns.getAll();
    const firstRecord = vlan.ip.dns.readConfig()[0];

    if (original[0] === undefined || original[1] === undefined || firstRecord === undefined) {
      throw new Error('Ethernet fixture must contain two DNS records');
    }

    expect(vlan.ip.dns.deleteOne(firstRecord)).not.toEqual([]);
    expect(vlan.ip.dns.getAll()).toEqual(original);

    const deleteAllQueries = vlan.ip.dns.deleteAll();

    expect(deleteAllQueries).not.toEqual([]);
    expect(vlan.ip.dns.getAll()).toEqual(original);
    expect(vlan.ip.dns.deleteAll()).toEqual(deleteAllQueries);
  });
});

describe('IPv6 getAll', () => {
  it('filters the disabled auto marker from IPv6 getAll()', () => {
    const {entity} = makeEntity({
      ipv6: {
        address: [{auto: false}, {address: '2001:db8::1'}],
        prefix: [{auto: false}, {prefix: '2001:db8::/64'}],
      },
    });

    expect(new Ipv6AddressField(entity).getAll()).toEqual(['2001:db8::1']);
    expect(new Ipv6PrefixField(entity).getAll()).toEqual(['2001:db8::/64']);
  });
});

describe('WrappedStringField', () => {
  it('reads wrapped config paths and preserves options', () => {
    const ap = wifiModel.fromResponses(loadScenario('wireless').responses)
      .get('WifiMaster0/AccessPoint0') as AccessPointEntity;

    expect(ap.wifi.psk.readConfig()).toBe('REDACTED');

    const field = new WrappedStringField(ap, 'mobile.operator', 'plmn', {defaultValue: 'x'});

    expect(field.getDefaultValue()).toBe('x');
  });
});

describe('NumberField', () => {
  it('reads numbers and defaults missing or null values', () => {
    const {entity} = makeEntity({values: {present: 17, text: '25', emptyText: '', invalid: NaN, empty: null}});

    expect(new NumberField(entity, 'values.present').readConfig()).toBe(17);
    expect(new NumberField(entity, 'values.text').readConfig()).toBe(25);
    expect(new NumberField(entity, 'values.emptyText').readConfig()).toBe(0);
    expect(new NumberField(entity, 'values.invalid').readConfig()).toBe(0);
    expect(new NumberField(entity, 'values.missing').readConfig()).toBe(0);
    expect(new NumberField(entity, 'values.empty').readConfig()).toBe(0);
  });
});

describe('BaseField requirements', () => {
  it('keeps the original requirement when options are changed', () => {
    const {entity} = makeEntity();
    const options = {requires: [unavailable()]};
    const field = new StringField(entity, 'test.value', options);

    options.requires.pop();

    options.requires = [];

    expect(field.writeConfig('x')).toEqual([]);
  });
});
