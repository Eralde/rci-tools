import * as _ from 'lodash-es';
import {describe, expect, it} from 'vitest';
import {createEntityModel, type DeviceResponses} from './entity-model';
import type {DeviceProfile} from './context';
import {SegmentEntity} from './entity/segment/segment.entity';
import {WifiMasterEntity} from './entity/wifi/wifi-master.entity';
import {WifiStationEntity} from './entity/wifi/wifi-station.entity';
import {isAccessPointEntity} from './entity/wifi/access-point.entity';
import {WIFI_BAND, WIFI_ENCRYPTION, type WifiEncryption, WifiEncryptionHelper} from './rci';
import {FIXTURE_SCENARIOS, loadScenario} from './__fixtures__/loader';
import {ENTITY_STATUS} from './entity-status';

// A WAN connected only over IPv6, with DS-Lite on top; `age` is omitted from the status details.
const IPV6_ONLY_LAYER = {conf: 'running', link: 'running', ctrl: 'running', ipv4: 'pending', ipv6: 'running'};
const IPV6_ONLY_DETAILS = {
  'base': {layer: 'conf', status: 'running'},
  'ethernet': {layer: 'link', status: 'running'},
  'l3-base': {layer: 'ctrl', status: 'running'},
  'ip': {layer: 'ipv4', status: 'pending'},
  'ip6': {layer: 'ipv6', status: 'running'},
  'dhcp-client': {layer: 'ipv4', status: 'pending', reason: 'deconfigured'},
  'ping-check': {layer: 'ipv4', status: 'pending'},
};
const DSLITE_LAYER = {conf: 'running', link: 'running', ctrl: 'running', ipv4: 'running'};
const DSLITE_DETAILS = {
  'base': {layer: 'conf', status: 'running'},
  'tunnel': {layer: 'link', status: 'running'},
  'l3-base': {layer: 'ctrl', status: 'running'},
  'ip': {layer: 'ipv4', status: 'running'},
  'ping-check': {layer: 'ipv4', status: 'running'},
};

const STATUS_CASES = [
  {
    name: 'all layers running',
    id: 'GigabitEthernet0/Vlan1',
    type: 'Vlan',
    showData: {address: '192.0.2.1'},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'running'},
    details: {},
    expected: {
      kind: 'running',
      status: ENTITY_STATUS.CONNECTED,
      extraInfo: {address: '192.0.2.1'},
    },
  },
  {
    name: 'configuration disabled',
    id: 'GigabitEthernet0/Vlan2',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'disabled', link: 'running', ipv4: 'running'},
    details: {base: {layer: 'conf', status: 'disabled'}},
    expected: {kind: 'disabled', status: ENTITY_STATUS.DISABLED},
  },
  {
    name: 'schedule suspends configuration',
    id: 'GigabitEthernet0/Vlan3',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'pending', link: 'running', ipv4: 'running'},
    details: {schedule: {layer: 'conf', status: 'pending'}},
    expected: {kind: 'disabled', status: ENTITY_STATUS.DISABLED_ON_SCHEDULE},
  },
  {
    name: 'MWS suspends configuration',
    id: 'GigabitEthernet0/Vlan4',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'pending', link: 'running', ipv4: 'running'},
    details: {mws: {layer: 'conf', status: 'pending'}},
    expected: {kind: 'disabled', status: ENTITY_STATUS.DISABLED_VIA_MWS},
  },
  {
    name: 'standby configuration',
    id: 'GigabitEthernet0/Vlan5',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'pending', link: 'running', ipv4: 'running'},
    details: {standby: {layer: 'conf', status: 'pending'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.ON_STANDBY},
  },
  {
    name: 'base configuration pending',
    id: 'GigabitEthernet0/Vlan6',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'pending', link: 'running', ipv4: 'running'},
    details: {base: {layer: 'conf', status: 'pending'}},
    expected: {kind: 'disabled', status: ENTITY_STATUS.DISABLED},
  },
  {
    name: 'IPv4 disabled',
    id: 'GigabitEthernet0/Vlan7',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'disabled'},
    details: {
      ip: {layer: 'ipv4', status: 'disabled'},
      ipv4: {layer: 'ipv4', status: 'disabled'},
    },
    expected: {kind: 'disabled', status: ENTITY_STATUS.NO_IPV4},
  },
  {
    name: 'IPv4 conflict',
    id: 'GigabitEthernet0/Vlan8',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'pending'},
    details: {'dhcp-client': {layer: 'ipv4', status: 'pending', reason: 'network conflict'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.IPV4_CONFLICT},
  },
  {
    name: 'link down during IPv4 setup',
    id: 'GigabitEthernet0/Vlan9',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'pending'},
    details: {'dhcp-client': {layer: 'ipv4', status: 'pending', reason: 'link-down'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.FAIL_LINK},
  },
  {
    name: 'space-spelled link down during IPv4 setup',
    id: 'GigabitEthernet0/Vlan10',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'pending', ipv6: 'disabled'},
    details: {'dhcp-client': {layer: 'ipv4', status: 'pending', reason: 'link down'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.FAIL_LINK},
  },
  {
    name: 'unknown pending configuration',
    id: 'GigabitEthernet0/Vlan11',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'pending', link: 'running', ipv4: 'running'},
    details: {},
    expected: {kind: 'unknown', status: ENTITY_STATUS.UNKNOWN},
  },
  {
    name: 'unlisted IPv4 failure',
    id: 'GigabitEthernet0/Vlan12',
    type: 'Vlan',
    showData: {},
    summaryLayer: {conf: 'running', link: 'running', ipv4: 'pending'},
    details: {'dhcp-client': {layer: 'ipv4', status: 'pending', reason: 'unlisted reason'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.FAIL_IPV4},
  },
  {
    name: 'port link pending',
    id: 'GigabitEthernet0/6',
    type: 'Port',
    showData: {},
    summaryLayer: {conf: 'running', link: 'pending', ipv4: 'running'},
    details: {ethernet: {layer: 'link', status: 'pending'}},
    expected: {kind: 'pending', status: ENTITY_STATUS.FAIL_LINK},
  },
  {
    name: 'IPv6 only, DHCPv4 still waiting',
    id: 'GigabitEthernet1',
    type: 'GigabitEthernet',
    showData: {},
    summaryLayer: IPV6_ONLY_LAYER,
    details: IPV6_ONLY_DETAILS,
    expected: {kind: 'pending', status: ENTITY_STATUS.FAIL_IPV4},
  },
  {
    name: 'IPv6 only, no processor explains IPv4',
    id: 'GigabitEthernet1',
    type: 'GigabitEthernet',
    showData: {address: '192.0.2.1'},
    summaryLayer: IPV6_ONLY_LAYER,
    details: _.omit(IPV6_ONLY_DETAILS, ['ip', 'dhcp-client', 'ping-check']),
    expected: {kind: 'running', status: ENTITY_STATUS.CONNECTED_TO_IPV6, extraInfo: {address: '192.0.2.1'}},
  },
];

const DEFAULT_RUNTIME: DeviceProfile = {mode: 'router', components: {}, features: {}};

interface WifiScenarioOptions {
  encryption?: Record<string, unknown>;
  psk?: string;
  components?: Record<string, boolean>;
  features?: Record<string, boolean>;
  show?: Record<string, unknown>;
}

const makeWifiScenario = (options: WifiScenarioOptions = {}) => {
  const masterName = 'WifiMasterTest';
  const accessPointName = `${masterName}/AccessPointTest`;
  const warnings: string[] = [];
  const runtime: DeviceProfile = {
    ...DEFAULT_RUNTIME,
    components: options.components ?? {},
    features: options.features ?? {},
  };
  const sc: Record<string, unknown> = {};
  const accessPointConfiguration: Record<string, unknown> = {};

  if (options.encryption !== undefined) {
    accessPointConfiguration['encryption'] = options.encryption;
  }

  if (options.psk !== undefined) {
    accessPointConfiguration['authentication'] = {'wpa-psk': {psk: options.psk}};
  }

  sc[accessPointName] = accessPointConfiguration;

  const responses: DeviceResponses = {
    show: {
      [masterName]: {id: masterName, type: 'WifiMaster', ...options.show},
      [accessPointName]: {id: accessPointName, type: 'AccessPoint'},
    },
    sc,
  };
  const model = createEntityModel({
    runtime: () => runtime,
    logger: {
      info: () => undefined,
      warning: (message) => warnings.push(message),
      error: () => undefined,
    },
  });
  const accessPoint = model.fromResponses(responses).get(accessPointName);

  if (!accessPoint || !isAccessPointEntity(accessPoint)) {
    throw new Error('test setup did not build the access point');
  }

  return {wifi: accessPoint.wifi, warnings, accessPoint};
};

const MODE_CASES: WifiEncryption[] = Object.values(WIFI_ENCRYPTION);

const makeSavedModeOptions = (mode: WifiEncryption): WifiScenarioOptions => {
  const settings = WifiEncryptionHelper.getModeSettings(mode);
  const encryption: Record<string, unknown> = {
    enable: settings.enable,
    wpa: settings.wpa,
    wpa2: settings.wpa2,
    wpa3: settings.wpa3,
    owe: settings.owe,
  };

  if (mode === WIFI_ENCRYPTION.WEP) {
    encryption['key'] = [{id: 1, hex: 'synthetic-wep', default: true}];
  }

  return {
    encryption,
    ...(settings.psk ? {psk: 'synthetic-psk'} : {}),
    components: settings.eap ? {'wpa-eap': true} : {},
    features: {wpa3: true},
  };
};

const expectedWifiQuery = (data: Record<string, unknown>) => {
  return [{
    path: 'interface',
    data: {...data, name: 'WifiMasterTest/AccessPointTest'},
    extractData: false,
  }];
};

const VALID_MODE_CHANGES = [
  {mode: WIFI_ENCRYPTION.NONE, data: null},
  {
    mode: WIFI_ENCRYPTION.WEP,
    data: {encryption: {enable: {no: false}, key: [{hex: 'synthetic-wep', id: 1, default: true}]}},
  },
  {
    mode: WIFI_ENCRYPTION.WPA,
    data: {
      encryption: {enable: {no: false}, wpa: {no: false}},
      authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
    },
  },
  {
    mode: WIFI_ENCRYPTION.WPA2,
    data: {
      encryption: {enable: {no: false}, wpa2: {no: false}},
      authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
    },
  },
  {
    mode: WIFI_ENCRYPTION.WPA_WPA2,
    data: {
      encryption: {enable: {no: false}, wpa: {no: false}, wpa2: {no: false}},
      authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
    },
  },
  {
    mode: WIFI_ENCRYPTION.WPA3,
    data: {
      encryption: {enable: {no: false}, wpa3: {no: false}},
      authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
    },
  },
  {
    mode: WIFI_ENCRYPTION.WPA2_WPA3,
    data: {
      encryption: {enable: {no: false}, wpa2: {no: false}, wpa3: {no: false}},
      authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
    },
  },
  {mode: WIFI_ENCRYPTION.OWE, data: {encryption: {enable: {no: false}, owe: {no: false}}}},
  {mode: WIFI_ENCRYPTION.WPA2_EAP, data: {encryption: {enable: {no: false}, wpa2: {no: false}}}},
  {
    mode: WIFI_ENCRYPTION.WPA_WPA2_EAP,
    data: {encryption: {enable: {no: false}, wpa: {no: false}, wpa2: {no: false}}},
  },
  {
    mode: WIFI_ENCRYPTION.WPA2_WPA3_EAP_TRANSITION,
    data: {encryption: {enable: {no: false}, wpa2: {no: false}, wpa3: {no: false}}},
  },
  {mode: WIFI_ENCRYPTION.WPA3_EAP, data: {encryption: {enable: {no: false}, wpa3: {no: false}}}},
  {
    mode: WIFI_ENCRYPTION.WPA3_EAP_SUITE_B,
    data: {encryption: {enable: {no: false}, wpa3: {'enable': true, 'suite-b': true}}},
  },
];


const registerRuntimeFixtureTest = (): void => {
  it('reports status and builds write queries from current runtime input', () => {
    let sawDefaultMaster = false;
    let sawDefaultStation = false;
    let sawHomeSegment = false;

    for (const scenarioName of FIXTURE_SCENARIOS) {
      const {responses, runtime: fixtureRuntime} = loadScenario(scenarioName);

      expect(fixtureRuntime).not.toHaveProperty('constants');

      const runtime: DeviceProfile = {
        mode: fixtureRuntime.mode,
        components: fixtureRuntime.components,
        features: fixtureRuntime.features,
      };
      const model = createEntityModel({runtime: () => runtime});
      const collection = model.fromResponses(responses);

      expect(runtime).not.toHaveProperty('constants');
      expect(collection.entities.length).toBeGreaterThan(0);

      for (const entity of collection.entities) {
        expect(entity.getStatus().status).toBeTruthy();
        expect(entity.description.writeConfig(`${scenarioName}:${entity.name}`)).toHaveLength(1);

        if (entity instanceof SegmentEntity && entity.name === 'Bridge0') {
          expect(entity.isHomeSegment()).toBe(true);

          sawHomeSegment = true;
        }

        if (entity instanceof WifiMasterEntity && entity.name === 'WifiMaster0') {
          expect(entity.band).toBe(WIFI_BAND.BAND_2_GHZ);

          sawDefaultMaster = true;
        }

        if (entity instanceof WifiStationEntity && entity.name.startsWith('WifiMaster0/')) {
          expect(entity.band).toBe(WIFI_BAND.BAND_2_GHZ);
          expect(entity.wifi.band).toBe(WIFI_BAND.BAND_2_GHZ);

          sawDefaultStation = true;
        }
      }
    }

    expect(sawDefaultMaster).toBe(true);
    expect(sawDefaultStation).toBe(true);
    expect(sawHomeSegment).toBe(true);
  });
};


const registerRuntimeStatusTests = (): void => {
  it.each(STATUS_CASES)('maps status for $name', ({id, type, showData, summaryLayer, details, expected}) => {
    const model = createEntityModel({runtime: () => DEFAULT_RUNTIME});
    const collection = model.fromResponses({
      show: {[id]: {id, type, ...showData, summary: {layer: summaryLayer}, details}},
      sc: {},
    });

    expect(collection.get(id)?.getStatus()).toMatchObject(expected);
  });

  it('identifies DSL devices from installed components only', () => {
    const cases = [
      {components: {}, expected: false},
      {components: {dsl: true}, expected: true},
      {components: {usbdsl: true}, expected: true},
    ];

    for (const {components, expected} of cases) {
      const runtime: DeviceProfile = {mode: 'router', components, features: {}};
      const model = createEntityModel({runtime: () => runtime});

      expect(model.context.isDslDevice()).toBe(expected);
    }
  });
};


const registerModeReadTests = (): void => {
  it('reads every encryption mode from its saved settings', () => {
    for (const mode of MODE_CASES) {
      const {wifi} = makeWifiScenario(makeSavedModeOptions(mode));

      expect(wifi.getEncryptionMode()).toBe(mode);
    }
  });

  it('reads the WPA3 enabled member form', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa3: {enabled: true}},
      psk: 'synthetic-psk',
    });

    expect(wifi.getEncryptionMode()).toBe(WIFI_ENCRYPTION.WPA3);
  });

  it('reads the WPA3 enable member form', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa3: {enable: true}},
      psk: 'synthetic-psk',
    });

    expect(wifi.getEncryptionMode()).toBe(WIFI_ENCRYPTION.WPA3);
  });

  it('does not treat a false Suite B marker as Suite B', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa3: {'enabled': true, 'suite-b': false}},
      components: {'wpa-eap': true},
    });

    expect(wifi.getEncryptionMode()).toBe(WIFI_ENCRYPTION.WPA3_EAP);
  });

  it('reads null for enabled settings with no recognized mode', () => {
    const unknownMode = makeWifiScenario({encryption: {enable: true, wpa4: true}});
    const noFlags = makeWifiScenario({encryption: {enable: true}});

    expect(unknownMode.wifi.getEncryptionMode()).toBeNull();
    expect(noFlags.wifi.getEncryptionMode()).toBeNull();
  });
};


const registerModeChangeTests = (): void => {
  it.each(VALID_MODE_CHANGES)('writes one exact query for $mode from disabled state', ({mode, data}) => {
    const {wifi} = makeWifiScenario({encryption: {enable: false}, features: {wpa3: true}, components: {'wpa-eap': true}});
    const settings = WifiEncryptionHelper.getModeSettings(mode);
    const target = mode === WIFI_ENCRYPTION.WEP
      ? {mode, wepKey: 'synthetic-wep'}
      : {mode, ...(settings.psk ? {psk: 'synthetic-psk'} : {})};
    const expected = data === null ? [] : expectedWifiQuery(data);

    expect(wifi.makeEncryptionModeQueries(target)).toEqual(expected);
  });

  it('does not clear an ignored WPA3 flag when the WPA mode is unchanged', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa: true, wpa3: true},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA})).toEqual([]);
  });

  it('returns no query for each already saved mode', () => {
    for (const mode of MODE_CASES) {
      const {wifi} = makeWifiScenario(makeSavedModeOptions(mode));

      expect(wifi.makeEncryptionModeQueries({mode})).toEqual([]);
    }
  });
};


const registerPskGateTests = (): void => {
  it.each([
    WIFI_ENCRYPTION.WPA,
    WIFI_ENCRYPTION.WPA2,
    WIFI_ENCRYPTION.WPA_WPA2,
    WIFI_ENCRYPTION.WPA3,
    WIFI_ENCRYPTION.WPA2_WPA3,
  ])('refuses %s with no saved or supplied PSK', (mode) => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: false}, features: {wpa3: true}});

    expect(wifi.makeEncryptionModeQueries({mode})).toEqual([]);
    expect(warnings).toEqual([
      'WifiMasterTest/AccessPointTest: Wi-Fi encryption mode ' + mode + ' needs a saved or supplied PSK; no queries returned',
    ]);
  });
};


const registerFeatureGateTests = (): void => {
  it.each([
    WIFI_ENCRYPTION.WPA3,
    WIFI_ENCRYPTION.WPA2_WPA3,
    WIFI_ENCRYPTION.OWE,
    WIFI_ENCRYPTION.WPA2_WPA3_EAP_TRANSITION,
    WIFI_ENCRYPTION.WPA3_EAP,
    WIFI_ENCRYPTION.WPA3_EAP_SUITE_B,
  ])('refuses %s without the wpa3 feature', (mode) => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: false},
      psk: 'synthetic-psk',
      components: {'wpa-eap': true},
    });

    expect(wifi.makeEncryptionModeQueries({mode, ...(
      WifiEncryptionHelper.getModeSettings(mode).psk ? {psk: 'synthetic-psk'} : {}
    )})).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('needs the wpa3 feature');
  });
};


const registerEapGateTests = (): void => {
  it.each([
    WIFI_ENCRYPTION.WPA2_EAP,
    WIFI_ENCRYPTION.WPA_WPA2_EAP,
    WIFI_ENCRYPTION.WPA2_WPA3_EAP_TRANSITION,
    WIFI_ENCRYPTION.WPA3_EAP,
    WIFI_ENCRYPTION.WPA3_EAP_SUITE_B,
  ])('refuses %s without the wpa-eap component', (mode) => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: false},
      psk: 'synthetic-psk',
      features: {wpa3: true},
    });

    expect(wifi.makeEncryptionModeQueries({mode})).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('needs the wpa-eap component');
  });
};


const registerWepRefusalTests = (): void => {
  it.each([
    {target: {mode: WIFI_ENCRYPTION.WEP}, encryption: {enable: false}},
    {target: {mode: WIFI_ENCRYPTION.WEP, wepKey: ''}, encryption: {enable: false}},
    {target: {mode: WIFI_ENCRYPTION.WEP, wepKey: ''}, encryption: {enable: true, key: [{id: 1, hex: 'synthetic-wep'}]}},
  ])('refuses WEP without a non-empty saved or supplied key', ({target, encryption}) => {
    const {wifi, warnings} = makeWifiScenario({encryption});

    expect(wifi.makeEncryptionModeQueries(target)).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('treats JavaScript null keys as left out and refuses keyless PSK and WEP changes', () => {
    const pskScenario = makeWifiScenario({encryption: {enable: false}});
    const wepScenario = makeWifiScenario({encryption: {enable: false}});

    expect(pskScenario.wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2, psk: null} as never)).toEqual([]);
    expect(pskScenario.warnings).toHaveLength(1);
    expect(wepScenario.wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WEP, wepKey: null} as never)).toEqual([]);
    expect(wepScenario.warnings).toHaveLength(1);
  });

  it('refuses an unknown JavaScript mode with a fixed warning', () => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: true, wpa2: true}, psk: 'synthetic-psk'});

    expect(wifi.makeEncryptionModeQueries({mode: 'wpa4'} as never)).toEqual([]);
    expect(warnings).toEqual([
      'WifiMasterTest/AccessPointTest: unknown Wi-Fi encryption mode; no queries returned',
    ]);
  });
};


const registerSavedPskTests = (): void => {
  it('keeps an empty saved PSK in the firmware mode read and clears it for EAP', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: '',
      components: {'wpa-eap': true},
    });

    expect(wifi.getEncryptionMode()).toBe(WIFI_ENCRYPTION.WPA2);
    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2_EAP})).toEqual(expectedWifiQuery({
      authentication: {'wpa-psk': {no: true}},
    }));
  });

  it('keeps a saved PSK when a PSK mode target leaves it out', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA})).toEqual(expectedWifiQuery({
      encryption: {wpa: {no: false}, wpa2: {no: true}},
    }));
  });
};


const registerSavedFlagTests = (): void => {
  it('clears saved WPA3 and OWE flags without the wpa3 feature', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true, wpa3: true, owe: true},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2})).toEqual(expectedWifiQuery({
      encryption: {wpa3: {no: true}, owe: {no: true}},
    }));
  });

  it('refuses a PSK for a mode that does not use one', () => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: false}, features: {wpa3: true}});

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.OWE, psk: 'synthetic-psk'})).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('does not use a PSK');
  });

  it('does not include supplied keys in refusal warnings', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: 'synthetic-saved-psk',
    });

    wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2, wepKey: 'synthetic-wep'} as never);
    wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.OWE, psk: 'synthetic-new-psk'});

    expect(warnings.join(' ')).not.toContain('synthetic-wep');
    expect(warnings.join(' ')).not.toContain('synthetic-new-psk');
    expect(warnings.join(' ')).not.toContain('synthetic-saved-psk');
  });
};


const registerCombinedQueryTests = (): void => {
  it('writes one combined query when mode flags and a new PSK change', () => {
    const {wifi} = makeWifiScenario({encryption: {enable: false}});

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2, psk: 'synthetic-psk'})).toEqual(
      expectedWifiQuery({
        encryption: {enable: {no: false}, wpa2: {no: false}},
        authentication: {'wpa-psk': {psk: 'synthetic-psk'}},
      }),
    );
  });

  it('writes one combined query when mode flags change and a saved PSK is removed', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: 'synthetic-psk',
      features: {wpa3: true},
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.OWE})).toEqual(expectedWifiQuery({
      encryption: {wpa2: {no: true}, owe: {no: false}},
      authentication: {'wpa-psk': {no: true}},
    }));
  });
};


const registerWepWriteTests = (): void => {
  it('writes only a supplied WEP key when the saved mode is already WEP', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, key: [{id: 1, hex: 'synthetic-old-wep', default: true}]},
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WEP, wepKey: 'synthetic-new-wep'})).toEqual(
      expectedWifiQuery({encryption: {key: [{hex: 'synthetic-new-wep', id: 1, default: true}]}}),
    );
  });

  it('refuses a WEP key for another mode even when that mode has a saved PSK', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2, wepKey: 'synthetic-wep'} as never)).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('refuses an empty replacement PSK', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
      psk: 'synthetic-old-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2, psk: ''})).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('writes Suite B with the device Suite B form', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa3: true},
      components: {'wpa-eap': true},
      features: {wpa3: true},
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA3_EAP_SUITE_B})).toEqual(
      expectedWifiQuery({encryption: {wpa3: {'enable': true, 'suite-b': true}}}),
    );
  });

  it('enables WEP from an off state when a saved key is present', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: false, key: [{id: 1, hex: 'synthetic-wep'}]},
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WEP})).toEqual(
      expectedWifiQuery({encryption: {enable: {no: false}}}),
    );
  });

  it('removes saved WEP keys by id when changing encryption mode', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, key: [{id: 1, hex: 'synthetic-wep-one'}, {id: 2, hex: 'synthetic-wep-two'}]},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2})).toEqual(expectedWifiQuery({
      encryption: {wpa2: {no: false}, key: [{id: 1, no: true}, {id: 2, no: true}]},
    }));
  });

  it('does not remove saved WEP keys when WPA2 stays selected', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true, key: [{id: 1, hex: 'synthetic-wep'}]},
      psk: 'synthetic-psk',
    });

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2})).toEqual([]);
  });
};


const registerFieldReplaceTests = (): void => {
  it('keeps the supplied WEP key value in the exact query', () => {
    const {wifi} = makeWifiScenario({encryption: {enable: false}});

    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WEP, wepKey: 'synthetic-wep'})).toEqual(
      expectedWifiQuery({encryption: {enable: {no: false}, key: [{hex: 'synthetic-wep', id: 1, default: true}]}}),
    );
  });

  it('clears only changed left-out encryption members in replace mode', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa: true, wpa2: true, wpa3: {enabled: true}},
    });

    expect(wifi.encryption.writeConfig({enable: true, wpa: true})).toEqual(expectedWifiQuery({
      encryption: {wpa2: {no: true}, wpa3: {no: true}},
    }));
  });

  it.each([
    {
      name: 'one saved key',
      saved: [{id: 1, hex: 'synthetic-wep-one'}],
      target: {enable: true, wpa2: true},
      keys: [{id: 1, no: true}],
    },
    {
      name: 'several saved keys',
      saved: [{id: 1, hex: 'synthetic-wep-one'}, {id: 2, hex: 'synthetic-wep-two'}],
      target: {enable: true, wpa2: true},
      keys: [{id: 1, no: true}, {id: 2, no: true}],
    },
    {
      name: 'a changed key beside a removed key',
      saved: [
        {id: 1, hex: 'synthetic-wep-old'},
        {id: 2, hex: 'synthetic-wep-removed'},
        {id: 3, hex: 'synthetic-wep-unchanged', default: true},
      ],
      target: {
        enable: true,
        wpa2: true,
        key: [
          {id: 1, hex: 'synthetic-wep-new', default: true},
          {id: 3, hex: 'synthetic-wep-unchanged', default: true},
        ],
      },
      keys: [{id: 2, no: true}, {id: 1, hex: 'synthetic-wep-new', default: true}],
    },
  ])('removes WEP keys with per-id commands for $name', ({saved, target, keys}) => {
    const {wifi} = makeWifiScenario({encryption: {enable: true, wpa2: true, key: saved}});

    expect(wifi.encryption.writeConfig(target)).toEqual(expectedWifiQuery({encryption: {key: keys}}));
  });

  it.each([
    {name: 'an empty list', key: []},
    {name: 'null', key: null},
  ])('removes all saved WEP keys when replacement key is $name', ({key}) => {
    const {wifi} = makeWifiScenario({
      encryption: {
        enable: true,
        wpa2: true,
        key: [{id: 1, hex: 'synthetic-wep-one'}, {id: 2, hex: 'synthetic-wep-two'}],
      },
    });

    expect(wifi.encryption.writeConfig({enable: true, wpa2: true, key})).toEqual(expectedWifiQuery({
      encryption: {key: [{id: 1, no: true}, {id: 2, no: true}]},
    }));
  });

};


const registerWepInputShapeTests = (): void => {
  it.each([
    {name: 'a string', key: 'abc'},
    {name: 'a null entry', key: [null]},
    {name: 'a nonnumeric id', key: [{id: '1', hex: 'synthetic-wep'}]},
  ])('refuses a WEP replacement with $name without putting its value into a query', ({key}) => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, key: [{id: 1, hex: 'synthetic-wep'}]},
    });

    expect(wifi.encryption.writeConfig({enable: true, key} as never)).toEqual([]);
    expect(warnings).toEqual([
      'WifiMasterTest/AccessPointTest, WifiEncryptionField: writeConfig() needs key as a list of {id, hex}; no queries returned',
    ]);
  });

  it('ignores malformed saved WEP entries in replacement and mode reads', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true, key: [null] as never},
      psk: 'synthetic-psk',
    });

    expect(wifi.encryption.writeConfig({enable: true, wpa2: true})).toEqual([]);
    expect(wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2})).toEqual([]);
  });
};


const registerFieldPatchTests = (): void => {
  it('does not put an already-off left-out member into a query when another value changes', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true, wpa3: {enabled: false}},
    });

    expect(wifi.encryption.writeConfig({enable: true, wpa: true, wpa2: true})).toEqual(expectedWifiQuery({
      encryption: {wpa: {no: false}},
    }));
  });

  it('patches only the changed flag and never returns sae or tkip', () => {
    const {wifi} = makeWifiScenario({
      encryption: {enable: true, wpa2: true, wpa3: {enabled: false}, sae: true, tkip: true},
    });

    expect(wifi.encryption.patchConfig({wpa: true})).toEqual(expectedWifiQuery({
      encryption: {wpa: {no: false}},
    }));
  });

  it('keeps a saved null member while changing a different encryption key', () => {
    const {wifi} = makeWifiScenario({encryption: {enable: true, wpa2: null}});

    expect(wifi.encryption.writeConfig({enable: false, wpa2: null})).toEqual(expectedWifiQuery({
      encryption: {enable: {no: true}},
    }));
  });
};


const registerEncryptionEnableTests = (): void => {
  it('refuses a whole encryption write without enable', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
    });

    expect(wifi.encryption.writeConfig({wpa3: true} as never)).toEqual([]);
    expect(wifi.encryption.writeConfig({enable: null, wpa2: true} as never)).toEqual([]);
    expect(warnings).toEqual([
      'WifiMasterTest/AccessPointTest, WifiEncryptionField: writeConfig() needs enable; no queries returned',
      'WifiMasterTest/AccessPointTest, WifiEncryptionField: writeConfig() needs enable; no queries returned',
    ]);
  });

  it('keeps a saved encryption object without enable unchanged', () => {
    const saved = {wpa2: true, key: [{id: 1, hex: 'synthetic-wep'}]};
    const {wifi, warnings} = makeWifiScenario({encryption: saved});

    expect(wifi.encryption.readConfig()).toEqual(saved);
    expect(wifi.encryption.writeConfig(saved as never)).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('refuses enable: true without a method unless it is the saved value', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
    });

    expect(wifi.encryption.writeConfig({enable: true})).toEqual([]);
    expect(wifi.encryption.writeConfig({enable: true, wpa2: false, key: []})).toEqual([]);
    expect(warnings).toEqual([
      'WifiMasterTest/AccessPointTest, WifiEncryptionField: an encryption method is needed when enable is true; no queries returned',
      'WifiMasterTest/AccessPointTest, WifiEncryptionField: an encryption method is needed when enable is true; no queries returned',
    ]);

    const savedWifi = makeWifiScenario({encryption: {enable: true}});

    expect(savedWifi.wifi.encryption.writeConfig(savedWifi.wifi.encryption.readConfig() as never)).toEqual([]);
    expect(savedWifi.warnings).toEqual([]);
  });
};


const registerEncryptionPatchMethodTests = (): void => {
  const warning =
    'WifiMasterTest/AccessPointTest, WifiEncryptionField: an encryption method is needed when enable is true; no queries returned';

  it('refuses a patch whose merged value enables encryption without a method', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
    });

    expect(wifi.encryption.patchConfig({wpa2: false})).toEqual([]);
    expect(warnings).toEqual([warning]);
  });

  it('keeps an equal patch of saved encryption without a warning', () => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: true}});

    expect(wifi.encryption.patchConfig({enable: true})).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('lets patchConfig() turn encryption off', () => {
    const {wifi, warnings} = makeWifiScenario({
      encryption: {enable: true, wpa2: true},
    });

    expect(wifi.encryption.patchConfig({enable: false})).toEqual(expectedWifiQuery({
      encryption: {enable: {no: true}},
    }));
    expect(warnings).toEqual([]);

    const brokenWifi = makeWifiScenario({encryption: {enable: true}});

    expect(brokenWifi.wifi.encryption.patchConfig({enable: false})).toEqual(expectedWifiQuery({
      encryption: {enable: {no: true}},
    }));
    expect(brokenWifi.warnings).toEqual([]);
  });

  it('treats another patch on an already broken saved value by the merged value', () => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: true}});

    expect(wifi.encryption.patchConfig({wpa2: false})).toEqual([]);
    expect(warnings).toEqual([warning]);
    expect(wifi.encryption.patchConfig({wpa2: true})).toEqual(expectedWifiQuery({
      encryption: {wpa2: {no: false}},
    }));
    expect(warnings).toEqual([warning]);
  });
};


const registerWifiStateTests = (): void => {
  it('does not turn null into a query that clears the whole encryption setting', () => {
    const {wifi, warnings} = makeWifiScenario({encryption: {enable: true, wpa2: true}});

    expect(wifi.encryption.writeConfig(null as never)).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('returns null for an empty DFS duration', () => {
    const {accessPoint} = makeWifiScenario({show: {dfs: {cac: ''}}});

    expect(accessPoint.wifi.getMasterEntity()?.getCurrentRemainingDfsCheckDuration()).toBeNull();
  });

  it('returns null for missing current SSID and DFS duration', () => {
    const {accessPoint} = makeWifiScenario();
    const masterName = 'WifiMasterTest';
    const stationName = `${masterName}/WifiStationTest`;
    const model = createEntityModel({runtime: () => DEFAULT_RUNTIME});
    const station = model.fromResponses({
      show: {
        [masterName]: {id: masterName, type: 'WifiMaster'},
        [stationName]: {id: stationName, type: 'WifiStation', ssid: ''},
      },
      sc: {},
    }).get(stationName);

    expect(accessPoint.wifi.getMasterEntity()?.getCurrentRemainingDfsCheckDuration()).toBeNull();

    if (!(station instanceof WifiStationEntity)) {
      throw new Error('test setup did not build the Wi-Fi station');
    }

    expect(station.getCurrentSsid()).toBeNull();
  });
};

describe('runtime input', () => {
  registerRuntimeFixtureTest();
  registerRuntimeStatusTests();
  registerModeReadTests();
  registerModeChangeTests();
  registerPskGateTests();
  registerFeatureGateTests();
  registerEapGateTests();
  registerWepRefusalTests();
  registerSavedPskTests();
  registerSavedFlagTests();
  registerCombinedQueryTests();
  registerWepWriteTests();
  registerFieldReplaceTests();
  registerWepInputShapeTests();
  registerFieldPatchTests();
  registerEncryptionEnableTests();
  registerEncryptionPatchMethodTests();
  registerWifiStateTests();
});

describe('status details', () => {
  const loadStatusDetails = () => {
    const {responses, runtime} = loadScenario('status-details');

    return createEntityModel({runtime: () => runtime}).fromResponses(responses);
  };

  it('reports a running interface as connected', () => {
    const bridge = loadStatusDetails().get('Bridge0');

    expect(bridge?.getStatus().status).toBe(ENTITY_STATUS.CONNECTED);
  });

  it('maps the WAN link-down status from its details', () => {
    const wan = loadStatusDetails().get('GigabitEthernet1');

    expect(wan?.getStatus()).toEqual({
      kind: 'pending',
      status: ENTITY_STATUS.FAIL_LINK,
      type: 'WARNING',
    });
  });

  it('maps a mobile SIM removal reason', () => {
    const mobile = loadStatusDetails().get('MwsMobile10');

    expect(mobile?.getStatus().status).toBe(ENTITY_STATUS.SIM_NOT_INSERTED);
  });

  it('reports a disabled interface as disabled', () => {
    const wireguard = loadStatusDetails().get('Wireguard0');

    expect(wireguard?.getStatus().status).toBe(ENTITY_STATUS.DISABLED);
  });

  it('keeps UNKNOWN when a host reply omits details', () => {
    const collection = createEntityModel({runtime: () => DEFAULT_RUNTIME}).fromResponses({
      show: {
        Bridge0: {
          id: 'Bridge0',
          type: 'Bridge',
          summary: {layer: {conf: 'running', link: 'running', ipv4: 'running', ipv6: 'running', ctrl: 'running'}},
        },
      },
      sc: {},
    });

    expect(collection.get('Bridge0')?.getStatus().status).toBe(ENTITY_STATUS.UNKNOWN);
  });
});

describe('IPv6-only interface with an IPv4-over-IPv6 child', () => {
  const getParentStatus = (childIpv4: string) => {
    const collection = createEntityModel({runtime: () => DEFAULT_RUNTIME}).fromResponses({
      show: {
        'GigabitEthernet1': {
          id: 'GigabitEthernet1',
          type: 'GigabitEthernet',
          summary: {layer: IPV6_ONLY_LAYER},
          details: IPV6_ONLY_DETAILS,
        },
        'GigabitEthernet1/DsLite0': {
          id: 'GigabitEthernet1/DsLite0',
          type: 'DsLite',
          traits: ['Ip46'],
          summary: {layer: {...DSLITE_LAYER, ipv4: childIpv4}},
          details: {...DSLITE_DETAILS, ip: {layer: 'ipv4', status: childIpv4}},
        },
      },
      sc: {},
    });

    return collection.get('GigabitEthernet1')?.getStatus().status;
  };

  it('is CONNECTED when the DS-Lite child is connected', () => {
    expect(getParentStatus('running')).toBe(ENTITY_STATUS.CONNECTED);
  });

  it('keeps the IPv4 failure when the DS-Lite child is not connected', () => {
    expect(getParentStatus('pending')).toBe(ENTITY_STATUS.FAIL_IPV4);
  });
});
