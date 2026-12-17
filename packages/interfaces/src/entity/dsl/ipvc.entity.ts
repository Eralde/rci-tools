import type {RciQuery} from '@rci-tools/core';
import {Igmp} from '../../capabilities/igmp';
import {DslLink} from '../../capabilities/dsl-link';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {InterlayerDeletable, ipvcCreation} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {IpvcField, type IpvcModel, MacAddressField} from '../../fields';
import {
  type EntityDto,
  type EntityLabelData,
  type EntityTypeInfo,
  type InterfaceEntityType,
  NDM_INTERLAYER_NAME,
} from '../../entity-model.types';
import type {DslEntity} from './dsl.entity';
import {InterfaceEntity} from '../interface.entity';
import {getIpvcRoleLabelData} from '../role-label';
import {NDM_NETWORK_ROLE, type NdmNetworkRole} from '../../rci';

export function getIpvcTypeInfo(entity: InterfaceEntity): EntityTypeInfo {
  return {parts: [NDM_INTERLAYER_NAME.IPVC, ...entity.getIp46TypeParts()]};
}

class IpvcRoles extends Roles {
  protected readonly ipvc: IpvcField;
  protected readonly dsl: DslLink;

  constructor(entity: InterfaceEntity, deps: {ipvc: IpvcField; dsl: DslLink}) {
    super(entity);
    this.ipvc = deps.ipvc;
    this.dsl = deps.dsl;
  }

  public override getRoles(): NdmNetworkRole[] {
    return this.ipvc.roles.readConfig();
  }
  public override getChangeRoleQuery(_roles: NdmNetworkRole[]): RciQuery[] {
    this.entity.ctx.logger.warning('IpvcEntity.getChangeRoleQuery: assign role via the "interface ipvc" interlayer!');

    return [];
  }
  public override hasAnyRole(): boolean {
    return this.ipvc.roles.hasAnyRole();
  }
  public override hasRole(role: NdmNetworkRole): boolean {
    return this.ipvc.roles.hasRole(role);
  }
  public override hasRoleOwner(): boolean {
    return this.hasAnyRole() && !this.hasRole(NDM_NETWORK_ROLE.INET);
  }
  public override getRoleOwner(): InterfaceEntityType | null {
    return this.hasRole(NDM_NETWORK_ROLE.INET) ? null : this.dsl.getInetIpvc();
  }
}

export class IpvcEntity extends InterfaceEntity {
  public static readonly NDM_INTERLAYER = NDM_INTERLAYER_NAME.IPVC;
  public static readonly creation = ipvcCreation;
  public readonly ipvc = new IpvcField(this);
  public readonly dsl = this.use(new DslLink(this, {ipvc: this.ipvc}));
  public readonly roles: IpvcRoles = this.use(new IpvcRoles(this, {ipvc: this.ipvc, dsl: this.dsl}));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly parentDslId = this.ctx.getParentDslInterface();
  public readonly lifecycle = this.use(new InterlayerDeletable(this, IpvcEntity.NDM_INTERLAYER));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
  }

  public override getTypeInfo(): EntityTypeInfo {
    return getIpvcTypeInfo(this);
  }
  public override getLabelData(): EntityLabelData {
    return getIpvcRoleLabelData(this, this.roles.getRoleOwner());
  }
}

export const isIpvcEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is IpvcEntity => {
  return entity instanceof IpvcEntity;
};

export interface IpvcCreationModel {
  config: IpvcModel;
  parent: DslEntity;
}
