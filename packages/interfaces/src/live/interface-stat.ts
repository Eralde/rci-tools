import type {RciQuery} from '@rci-tools/core';
import {isRecord, toNumber} from './live-data.utils';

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

/** Query live counters for one interface. */
export const interfaceStatQuery = (name: string): RciQuery<'show.interface.stat'> => {
  return {path: 'show.interface.stat', data: {name}};
};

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

/** Parses flat, `stat`-wrapped, and interface-name-keyed `show interface stat` replies. */
export const parseInterfaceStat = (reply: unknown, name: string): InterfaceStat | null => {
  if (!isRecord(reply)) {
    return null;
  }

  const source = unwrap(reply, name);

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
};
