import {isRecord, toNumber} from './reply.utils';
import type {InterfaceRead, InterfaceTarget} from './interface-read';

const COUNTER_KEYS = {
  rxBytes: 'rxbytes',
  txBytes: 'txbytes',
  rxPackets: 'rxpackets',
  txPackets: 'txpackets',
  rxErrors: 'rxerrors',
  txErrors: 'txerrors',
  rxDropped: 'rxdropped',
  txDropped: 'txdropped',
} as const;

export interface InterfaceStat {
  readonly timestampSeconds: number | null;
  readonly rxBytes: number | null;
  readonly txBytes: number | null;
  readonly rxPackets: number | null;
  readonly txPackets: number | null;
  readonly rxErrors: number | null;
  readonly txErrors: number | null;
  readonly rxDropped: number | null;
  readonly txDropped: number | null;
}

const unwrap = (reply: Record<string, unknown>, name: string): Record<string, unknown> => {
  let current = reply;

  for (let depth = 0; depth < 2; depth++) {
    const keyed = current[name];

    if (isRecord(keyed)) {
      current = keyed;

      continue;
    }

    const stat = current['stat'];

    if (isRecord(stat)) {
      current = stat;

      continue;
    }

    break;
  }

  return current;
};

const hasCounters = (source: Record<string, unknown>): boolean => {
  return source['timestamp'] !== undefined || Object.values(COUNTER_KEYS).some((key) => source[key] !== undefined);
};

/** Reads counters from `show interface stat` for any interface. */
export const interfaceStat: InterfaceRead<InterfaceTarget, InterfaceStat, 'show.interface.stat'> = {
  kind: 'measurement',
  query: (target) => ({path: 'show.interface.stat', data: {name: target.name}}),
  parse: (reply, target) => {
    if (!isRecord(reply)) {
      return null;
    }

    const source = unwrap(reply, target.name);

    if (!hasCounters(source)) {
      return null;
    }

    return {
      timestampSeconds: toNumber(source['timestamp']),
      rxBytes: toNumber(source[COUNTER_KEYS.rxBytes]),
      txBytes: toNumber(source[COUNTER_KEYS.txBytes]),
      rxPackets: toNumber(source[COUNTER_KEYS.rxPackets]),
      txPackets: toNumber(source[COUNTER_KEYS.txPackets]),
      rxErrors: toNumber(source[COUNTER_KEYS.rxErrors]),
      txErrors: toNumber(source[COUNTER_KEYS.txErrors]),
      rxDropped: toNumber(source[COUNTER_KEYS.rxDropped]),
      txDropped: toNumber(source[COUNTER_KEYS.txDropped]),
    };
  },
};
