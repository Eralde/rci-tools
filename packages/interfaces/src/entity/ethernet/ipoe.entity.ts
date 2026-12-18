import * as _ from 'lodash-es';
import type {ModelContext} from '../../context';
import {type InterfaceCollection, interlayerLists} from '../../collection';
import {Igmp, InterlayerDeletable, Ipv4, Ipv6, Isp, Roles, ipoeCreation} from '../../capabilities';
import {
  type EntityDto,
  type EntityTypeInfo,
  INTERLAYER_NAME,
  type InterfaceEntityType,
  type IpoeListItem,
} from '../../entity-model.types';
import {IpoeField, MacAddressField} from '../../fields';
import {EthernetProcessor} from '../../entity-status';
import {type PortEntity, isPortEntity} from '../port.entity';
import {InterfaceEntity} from '../interface.entity';
import type {NetworkRole} from '../../rci';

export class IpoeEntity extends InterfaceEntity {
  public static readonly DEVICE_INTERLAYER = INTERLAYER_NAME.IPOE;
  public static readonly creation = ipoeCreation;

  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly ipoe = new IpoeField(this);
  private readonly ipoeConfiguration: IpoeListItem | undefined = _.find(
    interlayerLists(this).ipoe,
    (item) => item.id === this.name,
  );
  public readonly lifecycle = this.use(new InterlayerDeletable(this, IpoeEntity.DEVICE_INTERLAYER));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  public getBusyVlanList(): number[] {
    return String(this.ipoeConfiguration?.['busy-vlan'] ?? '').split(',')
      .filter(Boolean)
      .map(Number);
  }

  public getInetPort(): PortEntity | null {
    const inetPort = this.deviceEntities
      .filter(isPortEntity)
      .find((item) => item.getLabel() === this.ipoe.readConfig().inet.ports[0]);

    return inetPort || null;
  }

  public getPortsByRole(role: NetworkRole): PortEntity[] {
    return this.deviceEntities
      .filter(isPortEntity)
      .filter((port) => port.roles.hasRole(role) && port.roles.getRoleOwner()?.name === this.name);
  }

  public override getTypeInfo(): EntityTypeInfo {
    return {
      parts: [IpoeEntity.DEVICE_INTERLAYER, ...this.getIp46TypeParts()],
    };
  }
}

export const isIpoeEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is IpoeEntity => {
  return entity instanceof IpoeEntity;
};
