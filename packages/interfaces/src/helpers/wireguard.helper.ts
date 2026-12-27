import {isRecord} from '../reads/reply.utils';

export type RawWireguardObject = Record<string, unknown>;

export interface IndexedWireguardPeer {
  index: number;
  peer: RawWireguardObject;
}

export const readString = (value: unknown): string | null => {
  return typeof value === 'string' && value.length > 0 ? value : null;
};

export const readNumber = (value: unknown): number | null => {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

export const readWireguard = (reply: unknown): RawWireguardObject | null => {
  if (!isRecord(reply)) {
    return null;
  }

  const wireguard = reply['wireguard'];

  return isRecord(wireguard) ? wireguard : null;
};

export const readIndexedPeers = (reply: unknown): IndexedWireguardPeer[] => {
  const peers = readWireguard(reply)?.['peer'];

  if (!Array.isArray(peers)) {
    return [];
  }

  return peers.flatMap((peer, index) => isRecord(peer) ? [{index, peer}] : []);
};

export const readPeers = (reply: unknown): RawWireguardObject[] => {
  return readIndexedPeers(reply).map(({peer}) => peer);
};
