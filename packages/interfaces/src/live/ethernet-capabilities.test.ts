import {expect, it} from 'vitest';
import {ethernetCapabilitiesQuery, parseEthernetCapabilities} from './ethernet-capabilities';

const NAME = 'XGigabitEthernet0/1';

it('builds a core-compatible query for one interface', () => {
  expect(ethernetCapabilitiesQuery(NAME)).toEqual({
    path: 'show.interface.ethernet.capabilities',
    data: {name: NAME},
  });
});

it('returns the largest advertised PHY speed in Mbps', () => {
  expect(parseEthernetCapabilities({mdi: {phy: [{speed: '100'}, {speed: 10000}, {speed: '2500'}]}})).toEqual({
    maxSpeedMbps: 10000,
  });
});

it('skips malformed entries and accepts numeric values', () => {
  expect(parseEthernetCapabilities({mdi: {phy: [{speed: 'bad'}, {speed: 1000}, null, {speed: -1}]}})).toEqual({
    maxSpeedMbps: 1000,
  });
});

it.each([undefined, null, [], {}, {mdi: {phy: []}}, {mdi: {phy: [{speed: 'bad'}]}}])(
  'returns null when reply has no usable PHY speeds: %j',
  (reply) => {
    expect(parseEthernetCapabilities(reply)).toBeNull();
  },
);
