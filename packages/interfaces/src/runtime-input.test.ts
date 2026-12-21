import * as _ from 'lodash-es';
import {describe, expect, it} from 'vitest';
import {createEntityModel} from './entity-model';
import type {DeviceProfile} from './context';
import {SegmentEntity} from './entity/segment/segment.entity';
import {WifiMasterEntity} from './entity/wifi/wifi-master.entity';
import {WifiStationEntity} from './entity/wifi/wifi-station.entity';
import {WIFI_BAND} from './rci';
import {FIXTURE_SCENARIOS, loadScenario} from './__fixtures__/loader';
import {ENTITY_STATUS} from './entity-status';

// A WAN connected only over IPv6, with DS-Lite on top (the owner's device reply, `age` dropped)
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

describe('runtime input', () => {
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
          expect(entity.band()).toBe(WIFI_BAND.BAND_2_GHZ);

          sawDefaultMaster = true;
        }

        if (entity instanceof WifiStationEntity && entity.name.startsWith('WifiMaster0/')) {
          expect(entity.getBand()).toBe(WIFI_BAND.BAND_2_GHZ);
          expect(entity.wifi.band()).toBe(WIFI_BAND.BAND_2_GHZ);

          sawDefaultStation = true;
        }
      }
    }

    expect(sawDefaultMaster).toBe(true);
    expect(sawDefaultStation).toBe(true);
    expect(sawHomeSegment).toBe(true);
  });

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
});

describe('device-captured status details', () => {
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

  it('maps a captured mobile SIM removal reason', () => {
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
