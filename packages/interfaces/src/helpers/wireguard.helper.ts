import {isRecord} from '../reads/reply.utils';

export type RawWireguardObject = Record<string, unknown>;

export const readWireguard = (reply: unknown): RawWireguardObject | null => {
  if (!isRecord(reply)) {
    return null;
  }

  const wireguard = reply['wireguard'];

  return isRecord(wireguard) ? wireguard : null;
};

export const readPeers = (reply: unknown): RawWireguardObject[] => {
  const peers = readWireguard(reply)?.['peer'];

  if (!Array.isArray(peers)) {
    return [];
  }

  return peers.filter(isRecord);
};
