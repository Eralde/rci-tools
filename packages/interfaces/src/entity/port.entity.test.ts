import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {createEntityModel} from '../entity-model';
import type {DeviceProfile} from '../context';
import {NETWORK_ROLE} from '../rci';
import {IpoeEntity} from './ethernet/ipoe.entity';
import {PortEntity, type PortLink, type PortMedium, type PortSfp} from './port.entity';

const runtime: DeviceProfile = {mode: 'router', components: {}, features: {}};

const loadPortFixture = (name: string): Record<string, unknown> => {
  return JSON.parse(readFileSync(new URL(`../__fixtures__/ports/${name}`, import.meta.url), 'utf8')) as Record<
    string,
    unknown
  >;
};

const comboSfpActive = loadPortFixture('show-interface-combo-sfp-active.json');
const comboRj45Active = loadPortFixture('show-interface-combo-rj45-active.json');
const separateSfpNoModule = loadPortFixture('show-interface-separate-sfp-no-module.json');

interface PortModelOptions {
  sc?: Record<string, unknown>;
  ipoe?: Record<string, unknown>;
  ipvc?: Record<string, unknown>;
  additionalShow?: Record<string, Record<string, unknown>>;
}

const makePort = (show: Record<string, unknown>, options: PortModelOptions = {}): PortEntity => {
  const id = typeof show['id'] === 'string' ? show['id'] : 'GigabitEthernet0/4';
  const model = createEntityModel({runtime: () => runtime});
  const collection = model.fromResponses({
    show: {...(options.additionalShow ?? {}), [id]: show},
    sc: options.sc ?? {},
    ipoe: options.ipoe ?? {},
    ipvc: options.ipvc ?? {},
  });
  const entity = collection.get(id);

  if (!(entity instanceof PortEntity)) {
    throw new Error(`Expected ${id} to resolve to PortEntity`);
  }

  return entity;
};

const makeEnvelope = (): Record<string, unknown> => {
  return {
    id: 'GigabitEthernet0/4',
    index: 4,
    label: '5',
    type: 'Port',
    traits: ['EthernetPort', 'SwitchPort'],
    summary: {layer: {conf: 'running', link: 'running', ipv4: 'disabled', ipv6: 'disabled', ctrl: 'disabled'}},
  };
};

const makeIpoePortCollection = (ipoe: Record<string, unknown>) => {
  const model = createEntityModel({runtime: () => runtime});

  return model.fromResponses({
    show: {
      'Ipoe0': {id: 'Ipoe0', type: 'GigabitEthernet'},
      'Ipoe1': {id: 'Ipoe1', type: 'GigabitEthernet'},
      'GigabitEthernet0/1': {...makeEnvelope(), id: 'GigabitEthernet0/1', label: '1'},
    },
    sc: {},
    ipoe,
    ipvc: {},
  });
};

const linkCases: Array<{name: string; show: Record<string, unknown>; expected: PortLink}> = [
  {
    name: 'SFP-active combo port',
    show: comboSfpActive,
    expected: {
      speedMbps: 1000,
      duplex: 'full',
      autoNegotiation: false,
      flowControl: null,
      eee: null,
      lastChangeSeconds: 3725.418,
    },
  },
  {
    name: 'RJ45-active combo port',
    show: comboRj45Active,
    expected: {
      speedMbps: 1000,
      duplex: 'full',
      autoNegotiation: true,
      flowControl: false,
      eee: false,
      lastChangeSeconds: null,
    },
  },
  {
    name: 'separate SFP port without link details',
    show: separateSfpNoModule,
    expected: {
      speedMbps: null,
      duplex: null,
      autoNegotiation: null,
      flowControl: null,
      eee: null,
      lastChangeSeconds: null,
    },
  },
];

const sfpCases: Array<{
  name: string;
  show: Record<string, unknown>;
  sfp: PortSfp | null;
  medium: PortMedium;
  isSfpPort: boolean;
  isComboPort: boolean;
  isSfpTransceiverActive: boolean;
}> = [
  {
    name: 'RJ45-only port',
    show: {...makeEnvelope(), 'active-medium': 'sfp', 'active-medium-type': 'sfp', 'active': true},
    sfp: null,
    medium: 'ethernet',
    isSfpPort: false,
    isComboPort: false,
    isSfpTransceiverActive: false,
  },
  {
    name: 'combo port with its RJ45 side active',
    show: comboRj45Active,
    sfp: {combo: true, module: null},
    medium: 'ethernet',
    isSfpPort: true,
    isComboPort: true,
    isSfpTransceiverActive: false,
  },
  {
    name: 'combo port with its SFP side active',
    show: comboSfpActive,
    sfp: {
      combo: true,
      module: {
        vendor: 'FAKE-OPTICS',
        partNumber: 'FO-SFP-LX10',
        serialNumber: 'FO2412000123',
        model: '1000BASE-LX',
        connector: 'LC',
        ddmi: {
          temperatureC: 36.5,
          vccV: 3.29,
          txBiasMa: 14.2,
          txPowerDbm: -5.2,
          rxPowerDbm: -9.87,
        },
      },
    },
    medium: 'sfp',
    isSfpPort: true,
    isComboPort: true,
    isSfpTransceiverActive: true,
  },
  {
    name: 'separate SFP port without a module',
    show: separateSfpNoModule,
    sfp: {combo: false, module: null},
    medium: 'sfp',
    isSfpPort: true,
    isComboPort: false,
    isSfpTransceiverActive: true,
  },
  {
    name: 'combo port with an unknown transceiver state',
    show: {
      ...makeEnvelope(),
      'sfp': {combo: true, transceiver: 'unknown'},
      'active-medium': 'ethernet',
      'active-medium-type': 'rj45',
      'active': false,
    },
    sfp: {combo: true, module: null},
    medium: null,
    isSfpPort: true,
    isComboPort: true,
    isSfpTransceiverActive: false,
  },
];

describe('PortEntity link', () => {
  it.each(linkCases)('maps reply fields for $name', ({show, expected}) => {
    expect(makePort(show).getCurrentLink()).toEqual(expected);
  });

  it('normalizes empty and malformed live fields while preserving zero', () => {
    const port = makePort({
      ...makeEnvelope(),
      'speed': '0',
      'duplex': '',
      'last-change': 'not-a-number',
      'auto-negotiation': 'unknown',
    });

    expect(port.getCurrentLink()).toEqual({
      speedMbps: 0,
      duplex: null,
      autoNegotiation: null,
      flowControl: null,
      eee: null,
      lastChangeSeconds: null,
    });
  });

  it('keeps HEAD parsing for live port readings', () => {
    const port = makePort({
      ...makeEnvelope(),
      'speed': '12abc',
      'last-change': '1 000',
    });

    expect(port.getCurrentLink().speedMbps).toBe(12);
    expect(port.getCurrentLink().lastChangeSeconds).toBe(1);
  });
});

describe('PortEntity SFP and medium', () => {
  it.each(sfpCases)(
    'derives SFP state for $name',
    ({show, sfp, medium, isSfpPort, isComboPort, isSfpTransceiverActive}) => {
      const port = makePort(show);

      expect(port.getCurrentSfp()).toEqual(sfp);
      expect(port.getCurrentMedium()).toBe(medium);
      expect(port.isSfpPort()).toBe(isSfpPort);
      expect(port.isComboPort()).toBe(isComboPort);
      expect(port.isSfpTransceiverActive()).toBe(isSfpTransceiverActive);
    },
  );

  it('recognizes a module from a non-empty model without a vendor object', () => {
    const port = makePort({...makeEnvelope(), sfp: {model: 'generic'}});

    expect(port.getCurrentSfp()).toEqual({
      combo: false,
      module: {
        vendor: null,
        partNumber: null,
        serialNumber: null,
        model: 'generic',
        connector: null,
        ddmi: null,
      },
    });
  });

  it('normalizes empty vendor text while preserving the reported module block', () => {
    const port = makePort({
      ...makeEnvelope(),
      sfp: {model: '', connector: '', vendor: {'name': '', 'part-number': '', 'serial-number': ''}},
    });

    expect(port.getCurrentSfp()).toEqual({
      combo: false,
      module: {
        vendor: null,
        partNumber: null,
        serialNumber: null,
        model: null,
        connector: null,
        ddmi: null,
      },
    });
  });

  it('returns null for an unparseable DDMI value while keeping other readings', () => {
    const sfp = comboSfpActive['sfp'] as Record<string, unknown>;
    const port = makePort({...comboSfpActive, sfp: {...sfp, temperature: 'unknown'}});

    expect(port.getCurrentSfp()?.module?.ddmi).toEqual({
      temperatureC: null,
      vccV: 3.29,
      txBiasMa: 14.2,
      txPowerDbm: -5.2,
      rxPowerDbm: -9.87,
    });
  });
});

describe('PortEntity IPoE port roles', () => {
  it('treats missing port lists as empty', () => {
    const port = makePort(
      {...makeEnvelope(), label: '1'},
      {ipoe: {GigabitEthernet1: {'inet-port': '0'}}},
    );

    expect(() => port.isWanPort()).not.toThrow();
    expect(port.isWanPort()).toBe(false);
  });

  it('matches a port number exactly', () => {
    const ipoe = {GigabitEthernet1: {'iptv-port': '10'}};

    expect(makePort({...makeEnvelope(), label: '1'}, {ipoe}).isWanPort()).toBe(false);
    expect(makePort({...makeEnvelope(), label: '10'}, {ipoe}).isWanPort()).toBe(false);
    expect(makePort({...makeEnvelope(), label: '10'}, {ipoe}).roles.getRoles()).toEqual([NETWORK_ROLE.IPTV]);
  });

  it.each(['inet-port', 'iptv-port', 'voip-port'] as const)(
    'returns the role and owner for comma-separated ports in %s',
    (key) => {
      const ipoe = {Ipoe0: {[key]: '1, 2'}};
      const options: PortModelOptions = {
        ipoe,
        additionalShow: {Ipoe0: {id: 'Ipoe0', type: 'GigabitEthernet'}},
      };
      const expectedRole = key === 'inet-port'
        ? NETWORK_ROLE.INET
        : key === 'iptv-port'
        ? NETWORK_ROLE.IPTV
        : NETWORK_ROLE.VOIP;
      const expectedWan = key === 'inet-port';
      const port1 = makePort({...makeEnvelope(), label: '1'}, options);
      const port2 = makePort({...makeEnvelope(), label: '2'}, options);

      expect(port1.roles.getRoles()).toEqual([expectedRole]);
      expect(port1.roles.hasRole(expectedRole)).toBe(true);
      expect(port1.roles.getRoleOwner()?.name).toBe('Ipoe0');
      expect(port1.roles.hasRoleOwner()).toBe(true);
      expect(port1.isWanPort()).toBe(expectedWan);
      expect(port2.roles.getRoles()).toEqual([expectedRole]);
      expect(port2.roles.getRoleOwner()?.name).toBe('Ipoe0');
    },
  );
});

describe('PortEntity IPoE role lookup', () => {
  it('finds IPTV and VoIP ports through the IPoE owner', () => {
    const model = createEntityModel({runtime: () => runtime});
    const collection = model.fromResponses({
      show: {
        'Ipoe0': {id: 'Ipoe0', type: 'GigabitEthernet'},
        'GigabitEthernet0/1': {...makeEnvelope(), id: 'GigabitEthernet0/1', label: '1'},
        'GigabitEthernet0/2': {...makeEnvelope(), id: 'GigabitEthernet0/2', label: '2'},
        'GigabitEthernet0/3': {...makeEnvelope(), id: 'GigabitEthernet0/3', label: '3'},
      },
      sc: {},
      ipoe: {Ipoe0: {'inet-port': '1', 'iptv-port': '2', 'voip-port': '3'}},
      ipvc: {},
    });
    const ipoe = collection.get('Ipoe0');

    if (!(ipoe instanceof IpoeEntity)) {
      throw new Error('IPoE fixture is missing Ipoe0');
    }

    expect(ipoe.getPortsByRole(NETWORK_ROLE.IPTV).map((port) => port.label)).toEqual(['2']);
    expect(ipoe.getPortsByRole(NETWORK_ROLE.VOIP).map((port) => port.label)).toEqual(['3']);
  });

  it.each([
    {
      name: 'IPTV owner first',
      ipoe: {Ipoe0: {'iptv-port': '1'}, Ipoe1: {'inet-port': '1'}},
    },
    {
      name: 'internet owner first',
      ipoe: {Ipoe1: {'inet-port': '1'}, Ipoe0: {'iptv-port': '1'}},
    },
  ])('prefers the internet owner when two IPoE interfaces claim the port ($name)', ({ipoe}) => {
    const collection = makeIpoePortCollection(ipoe);
    const port = collection.get('GigabitEthernet0/1');
    const ipoe1 = collection.get('Ipoe1');

    if (!(port instanceof PortEntity) || !(ipoe1 instanceof IpoeEntity)) {
      throw new Error('IPoE fixture is missing the port or internet owner');
    }

    expect(port.roles.getRoles()).toEqual([NETWORK_ROLE.INET]);
    expect(port.roles.getRoleOwner()?.name).toBe('Ipoe1');
    expect(port.isWanPort()).toBe(true);
    expect(ipoe1.getPortsByRole(NETWORK_ROLE.INET).map((item) => item.label)).toEqual(['1']);
  });

  it('returns every IPoE role assigned to one port', () => {
    const port = makePort(
      {...makeEnvelope(), label: '1'},
      {ipoe: {Ipoe0: {'inet-port': '1', 'iptv-port': '1'}}},
    );

    expect(port.roles.getRoles()).toEqual([NETWORK_ROLE.INET, NETWORK_ROLE.IPTV]);
    expect(port.isWanPort()).toBe(true);
  });

  it('uses the first role entry with an owner when own roles are mixed', () => {
    const port = makePort(
      {...makeEnvelope(), label: '1'},
      {
        sc: {'GigabitEthernet0/4': {role: [{role: NETWORK_ROLE.MISC}, {role: NETWORK_ROLE.INET, ifor: 'Ipoe0'}]}},
        additionalShow: {Ipoe0: {id: 'Ipoe0', type: 'GigabitEthernet'}},
      },
    );

    expect(port.roles.getRoles()).toEqual([NETWORK_ROLE.MISC, NETWORK_ROLE.INET]);
    expect(port.roles.getRoleOwner()?.name).toBe('Ipoe0');
    expect(port.isWanPort()).toBe(true);
  });
});

describe('PortEntity IPVC port roles', () => {
  it('treats a missing port list as empty for roles and owner', () => {
    const port = makePort({...makeEnvelope(), label: '1'}, {ipvc: {Ipvc0: {role: 'inet'}}});

    expect(() => port.isWanPort()).not.toThrow();
    expect(() => port.roles.getRoleOwner()).not.toThrow();
    expect(port.isWanPort()).toBe(false);
    expect(port.roles.getRoleOwner()).toBeNull();
    expect(port.roles.hasRoleOwner()).toBe(false);
  });

  it('treats a missing IPVC role as empty for roles and owner', () => {
    const port = makePort(
      {...makeEnvelope(), label: '1'},
      {
        ipvc: {Ipvc0: {port: '1'}},
        additionalShow: {Ipvc0: {id: 'Ipvc0', type: 'Unknown'}},
      },
    );

    expect(port.roles.getRoles()).toEqual([]);
    expect(port.roles.hasRole(NETWORK_ROLE.INET)).toBe(false);
    expect(port.roles.getRoleOwner()?.name).toBe('Ipvc0');
    expect(port.roles.hasRoleOwner()).toBe(true);
    expect(port.isWanPort()).toBe(false);
  });

  it('matches an IPVC port number exactly for roles and owner', () => {
    const options: PortModelOptions = {
      ipvc: {Ipvc0: {role: 'inet, iptv', port: '10'}},
      additionalShow: {Ipvc0: {id: 'Ipvc0', type: 'Unknown'}},
    };
    const port1 = makePort({...makeEnvelope(), label: '1'}, options);
    const port10 = makePort({...makeEnvelope(), label: '10'}, options);

    expect(port1.isWanPort()).toBe(false);
    expect(port1.roles.getRoleOwner()).toBeNull();
    expect(port10.isWanPort()).toBe(true);
    expect(port10.roles.getRoles()).toEqual([NETWORK_ROLE.INET, NETWORK_ROLE.IPTV]);
    expect(port10.roles.getRoleOwner()?.name).toBe('Ipvc0');
  });
});

describe('InterfaceEntity current MAC', () => {
  it('reads the current MAC address from show.mac', () => {
    const port = makePort({...makeEnvelope(), mac: '02:00:00:00:00:01'});

    expect(port.getCurrentMac()).toBe('02:00:00:00:00:01');
  });

  it.each([
    {name: 'absent', show: makeEnvelope()},
    {name: 'empty', show: {...makeEnvelope(), mac: ''}},
    {name: 'not a string', show: {...makeEnvelope(), mac: null}},
  ])('returns null when show.mac is $name', ({show}) => {
    expect(makePort(show).getCurrentMac()).toBeNull();
  });
});
