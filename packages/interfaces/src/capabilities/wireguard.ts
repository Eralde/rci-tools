import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {ListenPortField} from '../fields';
import {
  collectMembers,
  getKeyProblem,
  makePeerQueries,
  NO_SETTINGS,
} from '../fields/wireguard/peer-members';
import {readIndexedPeers, readNumber, readString, readWireguard, type RawWireguardObject} from '../helpers/wireguard.helper';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {WireguardPeer} from './wireguard-peer';

export {WireguardPeer};

export interface WireguardAllowedAddress {
  address: string;
  /** For IPv4 a dotted mask (as the device saves it) or a prefix length; for IPv6 a prefix length. */
  mask: string;
}

/** Settings of a new peer. Only the public key is required. */
export interface WireguardNewPeer {
  publicKey: string;
  description?: string;
  /** `host:port`; an IPv6 address goes in brackets. */
  endpoint?: string;
  /** Persistent keepalive interval in seconds. */
  keepalive?: number;
  allowedAddresses?: WireguardAllowedAddress[];
  /** Preshared key. */
  sharedKey?: string;
}

/** Changes of a peer. A member that is left out keeps its value. */
export interface WireguardPeerChanges {
  description?: string;
  /** `''` clears it. */
  endpoint?: string;
  /** `0` clears it. */
  keepalive?: number;
  /** Replaces the whole list. */
  allowedAddresses?: WireguardAllowedAddress[];
  /** `null` clears it; the key cannot be read back, so a given key is always in the query. */
  sharedKey?: string | null;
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
    this.listenPort = new ListenPortField(entity);
    this.peers = buildPeers(entity);
  }

  public getCurrentPublicKey(): string | null {
    return readString(readWireguard(this.entity.dto.show)?.['public-key']);
  }

  public getCurrentListenPort(): number | null {
    return readNumber(readWireguard(this.entity.dto.show)?.['listen-port']);
  }

  /**
   * Returns the query that adds a peer. Returns `[]` when a peer with this key is there already (saved or only in the live reply): the device
   * would take the query as a change and empty its comment.
   */
  public makeAddPeerQueries(peer: WireguardNewPeer): RciQuery[] {
    const {publicKey, ...settings} = peer;
    const {members, problems} = collectMembers(settings, NO_SETTINGS);
    const keyProblem = getKeyProblem('peer key', publicKey);

    if (keyProblem) {
      problems.unshift(keyProblem);
    }

    if (this.peers.some((existing) => existing.publicKey === publicKey)) {
      problems.push('a peer with this key is there already');
    }

    if (problems.length > 0) {
      this.entity.ctx.logger.warning(`${this.entity.name}, a new peer: ${problems.join(', ')}; no queries returned`);

      return [];
    }

    return makePeerQueries(this.entity.name, publicKey, '', members);
  }

  /**
   * Returns the query that sets the private key; without `privateKey` the device generates one. The key cannot be read back, so the
   * queries are always built.
   */
  public makePrivateKeyQueries(options: {privateKey?: string} = {}): RciQuery[] {
    if (!_.isPlainObject(options)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: makePrivateKeyQueries() needs an object or no argument; no queries returned`,
      );

      return [];
    }

    const {privateKey} = options;

    if (_.isEmpty(options)) {
      return makeConfigurationQueries(this.entity.name, 'wireguard.private-key', {});
    }

    const problem = getKeyProblem('private key', privateKey);

    if (problem) {
      this.entity.ctx.logger.warning(`${this.entity.name}: ${problem}; no queries returned`);

      return [];
    }

    return makeConfigurationQueries(this.entity.name, 'wireguard.private-key', privateKey);
  }
}
