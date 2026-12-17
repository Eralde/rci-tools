import type {RciQuery} from '@rci-tools/core';
import {isRecord, toNumber} from './live-data.utils';

export interface EthernetCapabilities {
  readonly maxSpeedMbps: number;
}

/** Query supported Ethernet PHY capabilities for one interface. */
export const ethernetCapabilitiesQuery = (name: string): RciQuery<'show.interface.ethernet.capabilities'> => {
  return {path: 'show.interface.ethernet.capabilities', data: {name}};
};

/** Returns the largest positive `mdi.phy[].speed` advertised by the device, in Mbps. */
export const parseEthernetCapabilities = (reply: unknown): EthernetCapabilities | null => {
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
};
