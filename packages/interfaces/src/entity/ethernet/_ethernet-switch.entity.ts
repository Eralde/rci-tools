import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {Roles} from '../../capabilities/roles';
import type {EntityDto, EntityLabelData, EntityTypeInfo} from '../../entity-model.types';
import {EthernetProcessor} from '../../entity-status';
import {MacAddressField} from '../../fields';
import {InterfaceEntity} from '../interface.entity';
import {IpvcEntity} from '../dsl/ipvc.entity';
import {getIpoeRoleLabelData, getIpvcRoleLabelData} from '../role-label';
import {IpoeEntity} from './ipoe.entity';

export abstract class EthernetSwitchEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  public override getLabelData(): EntityLabelData {
    const roleOwner = this.roles.getRoleOwner();

    if (!roleOwner) {
      return super.getLabelData();
    }

    if (roleOwner instanceof IpvcEntity) {
      return getIpvcRoleLabelData(this, roleOwner);
    }

    return getIpoeRoleLabelData(this);
  }

  public override getTypeInfo(): EntityTypeInfo {
    return {
      parts: [IpoeEntity.NDM_INTERLAYER, ...this.getIp46TypeParts()],
    };
  }
}
