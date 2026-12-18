import {isRecord, toNumber} from './reply.utils';
import type {InterfaceRead} from './interface-read';
import type {PortEntity} from '../entity/port.entity';

export interface PortPhy {
  readonly maxSpeedMbps: number;
}

/** Reads the largest positive PHY speed advertised by `show interface ethernet capabilities`, in Mbps. */
export const portPhy: InterfaceRead<PortEntity, PortPhy, 'show.interface.ethernet.capabilities'> = {
  kind: 'static',
  query: (port) => ({path: 'show.interface.ethernet.capabilities', data: {name: port.name}}),
  parse: (reply) => {
    if (!isRecord(reply) || !isRecord(reply['mdi']) || !Array.isArray(reply['mdi']['phy'])) {
      return null;
    }

    let maxSpeedMbps: number | null = null;

    for (const entry of reply['mdi']['phy']) {
      if (!isRecord(entry)) {
        continue;
      }

      const speed = toNumber(entry['speed']);

      if (speed !== null && speed > 0 && (maxSpeedMbps === null || speed > maxSpeedMbps)) {
        maxSpeedMbps = speed;
      }
    }

    if (maxSpeedMbps === null) {
      return null;
    }

    return {maxSpeedMbps};
  },
};
