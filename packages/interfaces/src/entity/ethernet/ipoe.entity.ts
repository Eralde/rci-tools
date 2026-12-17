import * as _ from 'lodash-es';
import type {ModelContext} from '../../context';
import {interlayerLists, type InterfaceCollection} from '../../collection';
import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {InterlayerDeletable, ipoeCreation} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import {
  type EntityDto,
  type EntityLabelData,
  type EntityTypeInfo,
  type InterfaceEntityType,
  NDM_INTERLAYER_NAME,
  type NdmRciIpoeListItem,
} from '../../entity-model.types';
import {IpoeField, MacAddressField} from '../../fields';
import {EthernetProcessor} from '../../entity-status';
import {type PortEntity, isPortEntity} from '../port.entity';
import {InterfaceEntity} from '../interface.entity';
import {NDM_NETWORK_ROLE, type NdmNetworkRole} from '../../rci';

export class IpoeEntity extends InterfaceEntity {
  public static readonly NDM_INTERLAYER = NDM_INTERLAYER_NAME.IPOE;
  public static readonly creation = ipoeCreation;

  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly ipoe = new IpoeField(this);
  private readonly ipoeConfiguration: NdmRciIpoeListItem | undefined = _.find(
    interlayerLists(this).ipoe,
    (item) => item.id === this.name,
  );
  public readonly lifecycle = this.use(new InterlayerDeletable(this, IpoeEntity.NDM_INTERLAYER));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  public override getLabelData(): EntityLabelData {
    const description = this.description.readConfig();
    const labelData = this.rename === this.ctx.WAN && description === this.ctx.WAN_DESCRIPTION
      ? {labelL10n: 'interface-translation.ISP'}
      : {label: description || this.name};
    const vlan = this.ipoeConfiguration?.['inet-vlan'];

    return {
      ...labelData,
      suffixData: {vlanList: vlan ? [vlan] : [], role: NDM_NETWORK_ROLE.INET},
    };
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

  public getPortsByRole(role: NdmNetworkRole): PortEntity[] {
    return this.deviceEntities
      .filter(isPortEntity)
      .filter((port) => port.roles.hasRole(role) && port.roles.getRoleOwner()?.name === this.name);
  }

  public override getTypeInfo(): EntityTypeInfo {
    return {
      parts: [IpoeEntity.NDM_INTERLAYER, ...this.getIp46TypeParts()],
    };
  }
}

export const isIpoeEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is IpoeEntity => {
  return entity instanceof IpoeEntity;
};
