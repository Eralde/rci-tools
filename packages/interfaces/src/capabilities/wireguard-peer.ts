import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {InterfaceEntity} from '../entity/interface.entity';
import {
  collectMembers,
  getAddressesProblem,
  makePeerQueries,
  toEntry,
  type PeerSettings,
  type PeerWriter,
} from '../fields/wireguard/peer-members';
import {
  PeerAllowedAddressesField,
  PeerDescriptionField,
  PeerEndpointField,
  PeerKeepaliveField,
} from '../fields/wireguard/peer.fields';
import {readNumber, readString, type RawWireguardObject} from '../helpers/wireguard.helper';
import {type GenericObject, NO_COMMAND} from '../rci';
import type {NumberField} from '../fields/basic/number.field';
import type {StringField} from '../fields/basic/string.field';
import type {WrappedStringField} from '../fields/basic/wrapped.string.field';
import type {ObjectListField} from '../fields/list/object.list.field';
import type {WireguardAllowedAddress, WireguardPeerChanges} from './wireguard';

export class WireguardPeer {
  public readonly publicKey: string;
  public readonly description: StringField;
  /** Configured endpoint in host:port form; an IPv6 address goes in brackets. `''` clears it. */
  public readonly endpoint: WrappedStringField;
  /** Persistent keepalive interval in seconds. `0` clears it. */
  public readonly keepalive: NumberField;
  /** Allowed addresses use a dotted IPv4 mask or an IPv6 prefix length. */
  public readonly allowedAddresses: ObjectListField<WireguardAllowedAddress, string>;
  readonly #live: RawWireguardObject | null;
  readonly #entity: InterfaceEntity;
  private readonly savedSettings: boolean;
  private readonly sharedKeySaved: boolean;

  constructor(
    entity: InterfaceEntity,
    publicKey: string,
    savedIndex: number,
    live: RawWireguardObject | null,
    saved: RawWireguardObject | null,
  ) {
    const readPath = `sc.wireguard.peer[${savedIndex}]`;
    const writer: PeerWriter = {
      change: (changes) => this.makeChangeQueries(changes),
      changeAddresses: (entries, extra) => this.makeAddressQueries(entries, extra),
    };

    this.#entity = entity;
    this.publicKey = publicKey;
    this.#live = live;
    this.savedSettings = saved !== null;

    const sharedKey = saved?.['preshared-key'];

    this.sharedKeySaved = typeof sharedKey === 'string' && sharedKey.length > 0;
    this.description = new PeerDescriptionField(entity, writer, {readPath: `${readPath}.comment`});
    this.endpoint = new PeerEndpointField(entity, writer, {readPath: `${readPath}.endpoint.address`});
    this.keepalive = new PeerKeepaliveField(entity, writer, {readPath: `${readPath}.keepalive-interval.interval`});
    this.allowedAddresses = new PeerAllowedAddressesField(entity, writer, {readPath: `${readPath}.allow-ips`});
  }

  public isOnline(): boolean {
    return this.#live?.['online'] === true;
  }

  public isEnabled(): boolean {
    return this.#live?.['enabled'] === true;
  }

  public getCurrentDescription(): string | null {
    return readString(this.#live?.['description']);
  }

  public getCurrentRxBytes(): number | null {
    return readNumber(this.#live?.['rxbytes']);
  }

  public getCurrentTxBytes(): number | null {
    return readNumber(this.#live?.['txbytes']);
  }

  public getCurrentVia(): string | null {
    return readString(this.#live?.['via']);
  }

  public hasSharedKey(): boolean {
    return this.sharedKeySaved;
  }

  public hasSavedSettings(): boolean {
    return this.savedSettings;
  }

  public hasLiveState(): boolean {
    return this.#live !== null;
  }

  /**
   * Returns one query that changes several settings of the peer. A member that is left out keeps its value;
   * `sharedKey: null` clears the shared key. The shared key cannot be read back, so a given key is always in the
   * query. Returns `[]` when nothing changes, and when a value is refused (also when the other members are good).
   */
  public makeChangeQueries(changes: WireguardPeerChanges): RciQuery[] {
    const {members, problems} = collectMembers(changes, this.getSettings());

    return this.makeEntryQueries(members, problems);
  }

  /** Returns the query that removes the peer, also one that only the live reply has: the device has it. */
  public makeDeletionQueries(): RciQuery[] {
    return makePeerQueries(this.#entity.name, this.publicKey, '', {...NO_COMMAND});
  }

  private getSettings(): PeerSettings {
    return {
      description: this.getPresentComment(),
      endpoint: this.endpoint.readConfig(),
      keepalive: this.keepalive.readConfig(),
      allowedAddresses: this.allowedAddresses.readConfig().map(toEntry),
      hasSharedKey: this.sharedKeySaved,
      isNew: false,
    };
  }

  private makeAddressQueries(entries: WireguardAllowedAddress[], extra: GenericObject = {}): RciQuery[] {
    const settings = this.getSettings();
    const isDeletion = !_.isEmpty(extra);
    const isSaved = (entry: WireguardAllowedAddress): boolean => {
      return settings.allowedAddresses.some((item) => _.isEqual(item, entry));
    };
    const changing = entries.map(toEntry).filter((entry) => isSaved(entry) === isDeletion);
    const problem = isDeletion ? null : getAddressesProblem(changing, settings);
    const members = changing.length ? {'allow-ips': changing.map((entry) => ({...entry, ...extra}))} : {};

    return this.makeEntryQueries(members, problem ? [problem] : []);
  }

  /** The comment the device has now. The saved settings are older when the configuration was not saved since. */
  private getPresentComment(): string {
    const live = this.#live?.['description'];

    return typeof live === 'string' ? live : this.description.readConfig();
  }

  private makeEntryQueries(members: GenericObject, problems: string[]): RciQuery[] {
    if (problems.length > 0) {
      this.#entity.ctx.logger.warning(`${this.#entity.name}, a peer: ${problems.join(', ')}; no queries returned`);

      return [];
    }

    return _.isEmpty(members)
      ? []
      : makePeerQueries(this.#entity.name, this.publicKey, this.getPresentComment(), members);
  }
}
