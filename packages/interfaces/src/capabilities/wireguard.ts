import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {ListenPortField, unavailable} from '../fields';
import {readPeers, readWireguard} from '../helpers';
import {isRecord} from '../reads/reply.utils';

export interface WireguardAllowedAddress {
  address: string;
  /** Dotted mask for IPv4; prefix length for IPv6. */
  mask: string;
}

export interface WireguardPeer {
  /** Peer key; joins live and saved replies. */
  publicKey: string;
  /** Live description when non-empty, otherwise saved comment; null when empty. */
  name: string | null;
  /** Configured host:port from saved settings; null when only live data exists. */
  endpoint: string | null;
  /** Live online state; null when only saved settings exist. */
  online: boolean | null;
  /** Live enabled state; null when only saved settings exist. */
  enabled: boolean | null;
  /** Received bytes from the live reply; null when only saved settings exist. */
  rxBytes: number | null;
  /** Sent bytes from the live reply; null when only saved settings exist. */
  txBytes: number | null;
  /**
   * Keepalive interval in seconds from saved settings; the replies do not show
   * the unit (general WireGuard convention).
   */
  keepalive: number | null;
  /** Allowed addresses from saved settings; null when only live data exists. */
  allowedAddresses: WireguardAllowedAddress[] | null;
  /** Interface the peer uses, from the live reply; null when only saved settings exist. */
  via: string | null;
  /** Whether saved settings have a non-empty shared key; the capability does not return the key. */
  hasSharedKey: boolean | null;
}

type RawObject = Record<string, unknown>;

interface PeerEntry {
  key: string;
  live: RawObject | null;
  settings: RawObject | null;
}

const readString = (value: unknown): string | null => {
  return typeof value === 'string' ? value : null;
};

const readNumber = (value: unknown): number | null => {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const readBoolean = (value: unknown): boolean | null => {
  return typeof value === 'boolean' ? value : null;
};

const readPeerName = (live: RawObject | null, settings: RawObject | null): string | null => {
  const description = live ? readString(live['description']) : null;

  if (description) {
    return description;
  }

  const comment = settings ? readString(settings['comment']) : null;

  return comment || null;
};

const readEndpoint = (settings: RawObject | null): string | null => {
  const endpoint = settings?.['endpoint'];

  return isRecord(endpoint) ? readString(endpoint['address']) : null;
};

const readKeepalive = (settings: RawObject | null): number | null => {
  const keepalive = settings?.['keepalive-interval'];

  return isRecord(keepalive) ? readNumber(keepalive['interval']) : null;
};

const readAllowedAddresses = (value: unknown): WireguardAllowedAddress[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  const addresses: WireguardAllowedAddress[] = [];

  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }

    const address = readString(item['address']);
    const mask = readString(item['mask']);

    if (address !== null && mask !== null) {
      addresses.push({address, mask});
    }
  }

  return addresses;
};

const peerHasSharedKey = (settings: RawObject): boolean => {
  const value = settings['preshared-key'];

  return typeof value === 'string' && value.length > 0;
};

const toPeer = ({key, live, settings}: PeerEntry): WireguardPeer => {
  return {
    publicKey: key,
    name: readPeerName(live, settings),
    endpoint: readEndpoint(settings),
    online: live ? readBoolean(live['online']) : null,
    enabled: live ? readBoolean(live['enabled']) : null,
    rxBytes: live ? readNumber(live['rxbytes']) : null,
    txBytes: live ? readNumber(live['txbytes']) : null,
    keepalive: readKeepalive(settings),
    allowedAddresses: settings ? readAllowedAddresses(settings['allow-ips']) : null,
    via: live ? readString(live['via']) : null,
    hasSharedKey: settings ? peerHasSharedKey(settings) : null,
  };
};

export class Wireguard extends Capability<'wireguard'> {
  public static readonly key = 'wireguard';
  protected readonly entity: InterfaceEntity;
  public readonly listenPort: ListenPortField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.listenPort = new ListenPortField(entity, {requires: [unavailable()]});
  }

  public get publicKey(): string | null {
    const wireguard = readWireguard(this.entity.dto.show);

    return readString(wireguard?.['public-key']);
  }

  public getCurrentListenPort(): number | null {
    return readNumber(readWireguard(this.entity.dto.show)?.['listen-port']);
  }

  public get peers(): WireguardPeer[] {
    const livePeers = readPeers(this.entity.dto.show);
    const settingPeers = readPeers(this.entity.dto.sc);
    const entries = new Map<string, PeerEntry>();

    const entryFor = (key: string): PeerEntry => {
      const existing = entries.get(key);

      if (existing) {
        return existing;
      }

      const entry: PeerEntry = {key, live: null, settings: null};

      entries.set(key, entry);

      return entry;
    };

    livePeers.forEach((peer) => {
      const key = readString(peer['public-key']);

      if (key) {
        entryFor(key).live = peer;
      }
    });

    settingPeers.forEach((peer) => {
      const key = readString(peer['key']);

      if (key) {
        entryFor(key).settings = peer;
      }
    });

    return [...entries.values()].map(toPeer);
  }
}
