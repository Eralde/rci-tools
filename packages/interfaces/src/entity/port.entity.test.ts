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

const makePort = (show: Record<string, unknown>): PortEntity => {
  const id = typeof show['id'] === 'string' ? show['id'] : 'GigabitEthernet0/4';
  const model = createEntityModel({runtime: () => runtime});
  const collection = model.fromResponses({show: {[id]: show}, sc: {}});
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
