import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {ListenPortField, unavailable} from '../fields';
import {readIndexedPeers, readNumber, readString, readWireguard, type RawWireguardObject} from '../helpers/wireguard.helper';
import {WireguardPeer} from './wireguard-peer';

export {WireguardPeer};

export interface WireguardAllowedAddress {
  address: string;
  /** Dotted mask for IPv4; prefix length for IPv6. */
  mask: string;
}

interface PeerEntry {
  key: string;
  live: RawWireguardObject | null;
  saved: RawWireguardObject | null;
  savedIndex: number;
}

const buildPeers = (entity: InterfaceEntity): readonly WireguardPeer[] => {
  const entries = new Map<string, PeerEntry>();

  const entryFor = (key: string): PeerEntry => {
    const existing = entries.get(key);

    if (existing) {
      return existing;
    }

    const entry: PeerEntry = {key, live: null, saved: null, savedIndex: -1};

    entries.set(key, entry);

    return entry;
  };

  readIndexedPeers(entity.dto.show).forEach(({peer}) => {
    const key = readString(peer['public-key']);

    if (key) {
      entryFor(key).live = peer;
    }
  });

  readIndexedPeers(entity.dto.sc).forEach(({peer, index}) => {
    const key = readString(peer['key']);

    if (key) {
      const entry = entryFor(key);

      entry.saved = peer;
      entry.savedIndex = index;
    }
  });

  return [...entries.values()].map(({key, live, saved, savedIndex}) => {
    return new WireguardPeer(entity, key, savedIndex, live, saved);
  });
};

export class Wireguard extends Capability<'wireguard'> {
  public static readonly key = 'wireguard';
  protected readonly entity: InterfaceEntity;
  public readonly listenPort: ListenPortField;
  public readonly peers: readonly WireguardPeer[];

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.listenPort = new ListenPortField(entity, {requires: [unavailable()]});
    this.peers = buildPeers(entity);
  }

  public getCurrentPublicKey(): string | null {
    return readString(readWireguard(this.entity.dto.show)?.['public-key']);
  }

  public getCurrentListenPort(): number | null {
    return readNumber(readWireguard(this.entity.dto.show)?.['listen-port']);
  }
}
