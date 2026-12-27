import {findDeviceEntity} from '../collection';
import {
  BooleanField,
  IP_GATEWAY,
  IP_NAME_SERVER,
  IP_NAME_SERVERS,
  Ipv4AddressField,
  ObjectListField,
  StringField,
  unavailable,
} from '../fields';
import {Ipv4Helper, StringHelper} from '../rci';
import {Ipv4LayerProcessor} from '../entity-status';
import {Capability, type With, has} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import {DnsServerHelper, type DnsServerRecord} from '../helpers';

const isDottedIpv4Mask = (mask: string): boolean => /^\d{1,3}(\.\d{1,3}){3}$/.test(mask);

export class Ipv4 extends Capability<'ip'> {
  public static readonly key = 'ip';
  public override readonly processor = Ipv4LayerProcessor;
  protected readonly entity: InterfaceEntity;
  public readonly address: Ipv4AddressField;
  public readonly gateway: StringField;
  public readonly acceptRemoteDns: BooleanField;
  public readonly mtu: StringField;
  public readonly dns: ObjectListField<DnsServerRecord>;

  constructor(
    entity: InterfaceEntity,
    options: {unavailable?: ReadonlyArray<'mtu' | 'dns'>} = {},
  ) {
    super();

    this.entity = entity;
    this.address = new Ipv4AddressField(entity);
    this.gateway = new StringField(entity, IP_GATEWAY);
    this.acceptRemoteDns = new BooleanField(entity, IP_NAME_SERVERS, {defaultValue: true});
    this.mtu = new StringField(
      entity,
      'ip.mtu',
      {
        requires: options.unavailable?.includes('mtu') ? [unavailable()] : [],
      },
    );
    this.dns = new ObjectListField(
      entity,
      DnsServerHelper.addressStrToNameServerObj,
      DnsServerHelper.nameServerObjToAddressStr,
      IP_NAME_SERVER,
      {requires: options.unavailable?.includes('dns') ? [unavailable()] : []},
    );
  }

  public getCurrentSubnet(): string | null {
    const address = this.getCurrentAddress();
    const mask = this.getCurrentMask();

    return address !== null && mask !== null && isDottedIpv4Mask(mask)
      ? `${address}/${Ipv4Helper.maskToCidr(mask)}`
      : null;
  }

  public getCurrentPrefixLength(): number | null {
    const mask = this.getCurrentMask();

    return mask === null || !isDottedIpv4Mask(mask) ? null : Ipv4Helper.maskToCidr(mask);
  }

  public getCurrentAddress(): string | null {
    return StringHelper.readCurrentText(showData(this.entity.dto)?.address);
  }

  public getCurrentMask(): string | null {
    return StringHelper.readCurrentText(showData(this.entity.dto)?.mask);
  }

  public getConflictEntity(): With<typeof Ipv4> | null {
    const conflict = StringHelper.readCurrentText(showData(this.entity.dto)?.conflict?.interface);

    if (conflict === null) {
      return null;
    }

    const entity = findDeviceEntity(this.entity, conflict);

    return entity && has(entity, Ipv4) ? entity : null;
  }
}
