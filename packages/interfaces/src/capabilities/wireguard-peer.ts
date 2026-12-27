import * as _ from 'lodash-es';
import type {InterfaceEntity} from '../entity/interface.entity';
import {unavailable} from '../fields';
import {NumberField} from '../fields/basic/number.field';
import {StringField} from '../fields/basic/string.field';
import {WrappedStringField} from '../fields/basic/wrapped.string.field';
import {ObjectListField} from '../fields/list/object.list.field';
import {readNumber, readString, type RawWireguardObject} from '../helpers/wireguard.helper';
import {isRecord} from '../reads/reply.utils';
import type {WireguardAllowedAddress} from './wireguard';

const fromAllowedAddress = (value: string): WireguardAllowedAddress => {
  const separator = value.lastIndexOf('/');

  if (separator < 0) {
    return {address: value, mask: ''};
  }

  return {address: value.slice(0, separator), mask: value.slice(separator + 1)};
};

const toAllowedAddress = (value: WireguardAllowedAddress): string => {
  return `${value.address}/${value.mask}`;
};

class AllowedAddressListField extends ObjectListField<WireguardAllowedAddress, string> {
  public override readConfig(): WireguardAllowedAddress[] {
    const list: unknown = _.get(this.entity.dto, this.readPath);

    if (!Array.isArray(list)) {
      return [];
    }

    return list.filter(isRecord).flatMap(({address, mask}) => {
      return typeof address === 'string' && typeof mask === 'string' ? [{address, mask}] : [];
    });
  }
}

export class WireguardPeer {
  public readonly publicKey: string;
  public readonly description: StringField;
  /** Configured endpoint in host:port form. */
  public readonly endpoint: WrappedStringField;
  /** Persistent keepalive interval in seconds. */
  public readonly keepalive: NumberField;
  /** Allowed addresses use a dotted IPv4 mask or an IPv6 prefix length. */
  public readonly allowedAddresses: ObjectListField<WireguardAllowedAddress, string>;
  readonly #live: RawWireguardObject | null;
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
    const requires = [unavailable()];

    this.publicKey = publicKey;
    this.#live = live;
    this.savedSettings = saved !== null;

    const sharedKey = saved?.['preshared-key'];

    this.sharedKeySaved = typeof sharedKey === 'string' && sharedKey.length > 0;
    this.description = new StringField(
      entity,
      'wireguard.peer',
      {
        readPath: `${readPath}.comment`,
        requires,
      },
    );
    this.endpoint = new WrappedStringField(
      entity,
      'wireguard.peer',
      'address',
      {
        readPath: `${readPath}.endpoint.address`,
        requires,
      },
    );
    this.keepalive = new NumberField(
      entity,
      'wireguard.peer',
      {
        readPath: `${readPath}.keepalive-interval.interval`,
        requires,
      },
    );
    this.allowedAddresses = new AllowedAddressListField(
      entity,
      fromAllowedAddress,
      toAllowedAddress,
      'wireguard.peer',
      {
        readPath: `${readPath}.allow-ips`,
        requires,
      },
    );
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
}
