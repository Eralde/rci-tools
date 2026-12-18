import {expect, it} from 'vitest';
import {portPhy} from './port-phy';
import type {PortEntity} from '../entity/port.entity';

const NAME = 'XGigabitEthernet0/1';
const port = {name: NAME} as PortEntity;

it('builds a core-compatible query for one interface', () => {
  expect(JSON.stringify(portPhy.query(port))).toBe(
    JSON.stringify({path: 'show.interface.ethernet.capabilities', data: {name: NAME}}),
  );
});

it('returns the largest advertised PHY speed in Mbps', () => {
  expect(portPhy.parse({mdi: {phy: [{speed: '100'}, {speed: 10000}, {speed: '2500'}]}}, port)).toEqual({
    maxSpeedMbps: 10000,
  });
});

it('skips malformed entries and accepts numeric values', () => {
  expect(portPhy.parse({mdi: {phy: [{speed: 'bad'}, {speed: 1000}, null, {speed: -1}]}}, port)).toEqual({
    maxSpeedMbps: 1000,
  });
});

it.each([undefined, null, [], {}, {mdi: {phy: []}}, {mdi: {phy: [{speed: 'bad'}]}}])(
  'returns null when reply has no usable PHY speeds: %j',
  (reply) => {
    expect(portPhy.parse(reply, port)).toBeNull();
  },
);
