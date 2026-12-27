import {
  BooleanField,
  IPV6_GATEWAY,
  IPV6_NAME_SERVERS,
  Ipv6AddressField,
  Ipv6NameServerField,
  Ipv6PrefixField,
  StringField,
} from '../fields';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import type {CurrentIpv6Address} from '../rci';

export const LINK_LOCAL_PREFIX = 'fe80';

export class Ipv6 extends Capability<'ipv6'> {
  public static readonly key = 'ipv6';
  protected readonly entity: InterfaceEntity;
  public readonly address: Ipv6AddressField;
  public readonly prefix: Ipv6PrefixField;
  public readonly gateway: StringField;
  public readonly dns: Ipv6NameServerField;
  public readonly acceptRemoteDns: BooleanField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.address = new Ipv6AddressField(entity);
    this.prefix = new Ipv6PrefixField(entity);
    this.gateway = new StringField(entity, IPV6_GATEWAY);
    this.dns = new Ipv6NameServerField(entity);
    this.acceptRemoteDns = new BooleanField(entity, IPV6_NAME_SERVERS, {defaultValue: true});
  }

  public getCurrentAddresses(includeLinkLocal: boolean = false): string[] {
    const addresses = showData(this.entity.dto)?.ipv6?.addresses;
    const list = Array.isArray(addresses) ? addresses as CurrentIpv6Address[] : [];

    return list
      .map((item) => item?.address ?? '')
      .filter(Boolean)
      .filter((address) => includeLinkLocal || !address.startsWith(LINK_LOCAL_PREFIX));
  }
}
