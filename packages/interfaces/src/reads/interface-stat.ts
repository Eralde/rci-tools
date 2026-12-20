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

const SPEED_KEYS = {
  rxSpeed: 'rxspeed',
  txSpeed: 'txspeed',
} as const;

const STAT_KEYS = [...Object.values(COUNTER_KEYS), ...Object.values(SPEED_KEYS)];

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
  /** Current receive speed in bits per second, as reported by the device. */
  readonly rxSpeed: number | null;
  /** Current transmit speed in bits per second, as reported by the device. */
  readonly txSpeed: number | null;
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

const hasStatData = (source: Record<string, unknown>): boolean => {
  return source['timestamp'] !== undefined || STAT_KEYS.some((key) => source[key] !== undefined);
};

/** Reads counters and current speeds from `show interface stat` for any interface. */
export const interfaceStat: InterfaceRead<InterfaceTarget, InterfaceStat, 'show.interface.stat'> = {
  kind: 'measurement',
  query: (target) => ({path: 'show.interface.stat', data: {name: target.name}}),
  parse: (reply, target) => {
    if (!isRecord(reply)) {
      return null;
    }

    const source = unwrap(reply, target.name);

    if (!hasStatData(source)) {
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
      rxSpeed: toNumber(source[SPEED_KEYS.rxSpeed]),
      txSpeed: toNumber(source[SPEED_KEYS.txSpeed]),
    };
  },
};
