import {expect, it} from 'vitest';
import {interfaceStat, type InterfaceStat} from './interface-stat';

const NAME = 'GigabitEthernet0/3';
const flatReply = {
  timestamp: '8387.675819',
  rxbytes: '1844674407',
  txbytes: '987654321',
  rxpackets: '1234567',
  txpackets: '765432',
  rxerrors: '0',
  txerrors: '3',
  rxdropped: '1',
  txdropped: '0',
};
const expected: InterfaceStat = {
  timestampSeconds: 8387.675819,
  rxBytes: 1844674407,
  txBytes: 987654321,
  rxPackets: 1234567,
  txPackets: 765432,
  rxErrors: 0,
  txErrors: 3,
  rxDropped: 1,
  txDropped: 0,
};

it('builds a core-compatible query for one interface', () => {
  expect(JSON.stringify(interfaceStat.query({name: NAME}))).toBe(
    JSON.stringify({path: 'show.interface.stat', data: {name: NAME}}),
  );
});

it.each([
  ['flat', flatReply],
  ['stat wrapped', {stat: flatReply}],
  ['keyed by interface name', {[NAME]: flatReply}],
])('parses the %s counter reply', (_shape, reply) => {
  expect(interfaceStat.parse(reply, {name: NAME})).toEqual(expected);
});

it('returns null parts for missing or unparseable counters', () => {
  expect(interfaceStat.parse({[NAME]: {stat: {rxbytes: 'bad', txbytes: 10}}}, {name: NAME})).toEqual({
    timestampSeconds: null,
    rxBytes: null,
    txBytes: 10,
    rxPackets: null,
    txPackets: null,
    rxErrors: null,
    txErrors: null,
    rxDropped: null,
    txDropped: null,
  });
});

it.each([undefined, null, [], 'no reply', {}, {Other: flatReply}])('returns null for an odd reply: %j', (reply) => {
  expect(interfaceStat.parse(reply, {name: NAME})).toBeNull();
});
