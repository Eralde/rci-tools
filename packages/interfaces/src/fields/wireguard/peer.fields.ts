import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {WireguardAllowedAddress} from '../../capabilities/wireguard';
import type {EntityCore} from '../../entity-core';
import {NO_COMMAND} from '../../rci';
import type {FieldOptions} from '../_base.field';
import {NumberField} from '../basic/number.field';
import {StringField} from '../basic/string.field';
import {WrappedStringField} from '../basic/wrapped.string.field';
import {ObjectListField} from '../list/object.list.field';
import type {RciListType} from '../list/list.types';
import type {PeerWriter} from './peer-members';

export class PeerDescriptionField extends StringField {
  readonly #writer: PeerWriter;

  constructor(entity: EntityCore, writer: PeerWriter, options: FieldOptions<string>) {
    super(entity, 'wireguard.peer', options);

    this.#writer = writer;
  }

  public override writeConfig(description: string): RciQuery[] {
    return this.#writer.change({description});
  }
}

export class PeerEndpointField extends WrappedStringField {
  readonly #writer: PeerWriter;

  constructor(entity: EntityCore, writer: PeerWriter, options: FieldOptions<string>) {
    super(entity, 'wireguard.peer', 'address', options);

    this.#writer = writer;
  }

  public override writeConfig(endpoint: string): RciQuery[] {
    return this.#writer.change({endpoint});
  }
}

export class PeerKeepaliveField extends NumberField {
  readonly #writer: PeerWriter;

  constructor(entity: EntityCore, writer: PeerWriter, options: FieldOptions<number>) {
    super(entity, 'wireguard.peer', options);

    this.#writer = writer;
  }

  public override writeConfig(keepalive: number): RciQuery[] {
    return this.#writer.change({keepalive});
  }
}

const fromScalar = (value: string): WireguardAllowedAddress => {
  const separator = value.lastIndexOf('/');

  return separator < 0
    ? {address: value, mask: ''}
    : {address: value.slice(0, separator), mask: value.slice(separator + 1)};
};

const toScalar = ({address, mask}: WireguardAllowedAddress): string => `${address}/${mask}`;

export class PeerAllowedAddressesField extends ObjectListField<WireguardAllowedAddress, string> {
  readonly #writer: PeerWriter;

  constructor(entity: EntityCore, writer: PeerWriter, options: FieldOptions<RciListType<WireguardAllowedAddress>>) {
    super(entity, fromScalar, toScalar, 'wireguard.peer', options);

    this.#writer = writer;
  }

  public override readConfig(): WireguardAllowedAddress[] {
    const list: unknown = _.get(this.entity.dto, this.readPath);

    if (!Array.isArray(list)) {
      return [];
    }

    return list.flatMap((item: unknown) => {
      const {address, mask} = (item ?? {}) as Partial<WireguardAllowedAddress>;

      return typeof address === 'string' && typeof mask === 'string' ? [{address, mask}] : [];
    });
  }

  public override writeConfig(list: RciListType<WireguardAllowedAddress>): RciQuery[] {
    return this.#writer.change({allowedAddresses: list as WireguardAllowedAddress[]});
  }

  public override setAll(list: string[]): RciQuery[] {
    return this.#writer.change({allowedAddresses: list.map(fromScalar)});
  }

  public override deleteAll(): RciQuery[] {
    return this.setAll([]);
  }

  public override addOne(item: WireguardAllowedAddress): RciQuery[] {
    return this.#writer.changeAddresses([item]);
  }

  public override deleteOne(item: WireguardAllowedAddress): RciQuery[] {
    return this.#writer.changeAddresses([item], NO_COMMAND);
  }
}
