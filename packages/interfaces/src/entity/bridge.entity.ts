import * as _ from 'lodash-es';
import {Igmp} from '../capabilities/igmp';
import {Include} from '../capabilities/include';
import {Ipv4} from '../capabilities/ipv4';
import {Ipv6} from '../capabilities/ipv6';
import {Isp} from '../capabilities/isp';
import {Creatable} from '../capabilities/lifecycle';
import {Roles} from '../capabilities/roles';
import {
  type EntityDto,
  type EntityTypeInfo,
  type InterfaceEntityType,
  NDM_INTERFACE_TYPE,
  type NdmRciIpvcListItem,
} from '../entity-model.types';
import type {ModelContext} from '../context';
import {findDeviceEntity, interlayerLists, type InterfaceCollection} from '../collection';
import {MacAddressField} from '../fields';
import {NDM_NETWORK_ROLE} from '../rci';
import {InterfaceEntity} from './interface.entity';
import {DslEntity} from './dsl/dsl.entity';
import {IpvcEntity, getIpvcTypeInfo} from './dsl/ipvc.entity';

export class BridgeEntity extends InterfaceEntity {
  public static readonly NDM_TYPE = NDM_INTERFACE_TYPE.Bridge;
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly include = this.use(new Include(this));
  public readonly mac = new MacAddressField(this);

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
  }

  public getRelatedIpvcItems(): NdmRciIpvcListItem[] {
    return _.filter(interlayerLists(this).ipvc, (item) => _.get(item, 'bridge', '') === this.name);
  }

  public getRelatedIpvcEntities(): Array<DslEntity | IpvcEntity> {
    return this.getRelatedIpvcItems()
      .map((ipvc) => findDeviceEntity(this, ipvc.id))
      .filter((item): item is DslEntity | IpvcEntity => item instanceof DslEntity || item instanceof IpvcEntity);
  }

  public isDslBridge(): boolean {
    return this.getRelatedIpvcEntities().length > 0;
  }

  public override getTypeInfo(): EntityTypeInfo {
    const relatedIpvcList = this.getRelatedIpvcItems();

    if (relatedIpvcList.length === 0 || relatedIpvcList[0]?.role !== NDM_NETWORK_ROLE.INET) {
      return super.getTypeInfo();
    }

    return getIpvcTypeInfo(this);
  }
}

export const isBridgeEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is BridgeEntity => {
  return entity instanceof BridgeEntity;
};
