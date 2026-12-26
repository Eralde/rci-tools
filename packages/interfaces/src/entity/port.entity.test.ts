import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {createEntityModel} from '../entity-model';
import type {DeviceProfile} from '../context';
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
  ipoe?: Record<string, unknown>;
  ipvc?: Record<string, unknown>;
  additionalShow?: Record<string, Record<string, unknown>>;
}

const makePort = (show: Record<string, unknown>, options: PortModelOptions = {}): PortEntity => {
  const id = typeof show['id'] === 'string' ? show['id'] : 'GigabitEthernet0/4';
  const model = createEntityModel({runtime: () => runtime});
  const collection = model.fromResponses({
    show: {...(options.additionalShow ?? {}), [id]: show},
    sc: {},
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
    expect(makePort(show).link).toEqual(expected);
  });
});

describe('PortEntity SFP and medium', () => {
  it.each(sfpCases)(
    'derives SFP state for $name',
    ({show, sfp, medium, isSfpPort, isComboPort, isSfpTransceiverActive}) => {
      const port = makePort(show);

      expect(port.sfp).toEqual(sfp);
      expect(port.medium).toBe(medium);
      expect(port.isSfpPort()).toBe(isSfpPort);
      expect(port.isComboPort()).toBe(isComboPort);
      expect(port.isSfpTransceiverActive()).toBe(isSfpTransceiverActive);
    },
  );

  it('recognizes a module from a non-empty model without a vendor object', () => {
    const port = makePort({...makeEnvelope(), sfp: {model: 'generic'}});

    expect(port.sfp).toEqual({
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

  it('returns null for an unparseable DDMI value while keeping other readings', () => {
    const sfp = comboSfpActive['sfp'] as Record<string, unknown>;
    const port = makePort({...comboSfpActive, sfp: {...sfp, temperature: 'unknown'}});

    expect(port.sfp?.module?.ddmi).toEqual({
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
    expect(makePort({...makeEnvelope(), label: '10'}, {ipoe}).isWanPort()).toBe(true);
  });

  it.each(['inet-port', 'iptv-port', 'voip-port'] as const)(
    'trims whitespace around comma-separated port numbers in %s',
    (key) => {
      const ipoe = {GigabitEthernet1: {[key]: '1, 2'}};

      expect(makePort({...makeEnvelope(), label: '1'}, {ipoe}).isWanPort()).toBe(true);
      expect(makePort({...makeEnvelope(), label: '2'}, {ipoe}).isWanPort()).toBe(true);
    },
  );
});

describe('PortEntity IPVC port roles', () => {
  it('treats a missing port list as empty for roles and owner', () => {
    const port = makePort({...makeEnvelope(), label: '1'}, {ipvc: {Ipvc0: {role: 'inet'}}});

    expect(() => port.isWanPort()).not.toThrow();
    expect(() => port.roles.getRoleOwner()).not.toThrow();
    expect(port.isWanPort()).toBe(false);
    expect(port.roles.getRoleOwner()).toBeNull();
  });

  it('matches an IPVC port number exactly for roles and owner', () => {
    const options: PortModelOptions = {
      ipvc: {Ipvc0: {role: 'inet', port: '10'}},
      additionalShow: {Ipvc0: {id: 'Ipvc0', type: 'Unknown'}},
    };
    const port1 = makePort({...makeEnvelope(), label: '1'}, options);
    const port10 = makePort({...makeEnvelope(), label: '10'}, options);

    expect(port1.isWanPort()).toBe(false);
    expect(port1.roles.getRoleOwner()).toBeNull();
    expect(port10.isWanPort()).toBe(true);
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
    {name: 'not a string', show: {...makeEnvelope(), mac: null}},
  ])('returns an empty string when show.mac is $name', ({show}) => {
    expect(makePort(show).getCurrentMac()).toBe('');
  });
});
