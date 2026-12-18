import {findDeviceEntity} from '../collection';
import {
  BooleanField,
  IP_GATEWAY,
  IP_NAME_SERVER,
  IP_NAME_SERVERS,
  Ipv4AddressField,
  ObjectListField,
  StringField,
} from '../fields';
import {unavailable} from '../fields/requirements';
import {Ipv4Helper} from '../rci';
import {Ipv4LayerProcessor} from '../entity-status';
import {Capability, type With, has} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import {DnsServerHelper, type DnsServerRecord} from '../helpers';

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

  public getSubnetString(): string {
    const addressConfig = this.address.readConfig();
    const address = this.getCurrentAddress() || addressConfig.address;
    const mask = this.getCurrentMask() || addressConfig.mask;

    return address && mask ? `${address}/${Ipv4Helper.maskToCidr(mask)}` : '';
  }

  public getSubnetSize(): number | null {
    const subnetSize = Number(this.getSubnetString().split('/')[1]);

    return Number.isNaN(subnetSize) ? null : subnetSize;
  }

  public getCurrentAddress(): string {
    return String(showData(this.entity.dto)?.address ?? '');
  }

  public getCurrentMask(): string {
    return String(showData(this.entity.dto)?.mask ?? '');
  }

  public hasConflictWith(): With<typeof Ipv4> | null {
    const conflict = showData(this.entity.dto)?.conflict?.interface;
    const entity = findDeviceEntity(this.entity, String(conflict ?? ''));

    return entity && has(entity, Ipv4) ? entity : null;
  }
}
