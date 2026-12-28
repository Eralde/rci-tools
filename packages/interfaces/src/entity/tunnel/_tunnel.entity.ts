import * as _ from 'lodash-es';
import {Creatable, Igmp, Ipv4, Ipv6, Isp, Roles} from '../../capabilities';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {AdjustMssField, AuthField, BooleanField, IpRemoteField, StringField, ViaField} from '../../fields';
import type {EntityDto, EntityTypeInfo, InterfaceEntityType} from '../../entity-model.types';
import {PppProcessor} from '../../entity-status';
import {NETWORK_ROLE} from '../../rci';
import {InterfaceEntity} from '../interface.entity';

export abstract class TunnelEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly auth = new AuthField(this);
  public readonly adjustMss = new AdjustMssField(this);
  public readonly ipcpDefaultRoute = new BooleanField(this, 'ipcp.default-route');
  public readonly ipcpDnsRoutes = new BooleanField(this, 'ipcp.dns-routes');
  public readonly ipcpAddress = new BooleanField(this, 'ipcp.address');
  public readonly ipv6cp = new BooleanField(this, 'ipv6cp');
  public readonly peer = new StringField(this, 'peer');
  public readonly remote = new IpRemoteField(this);
  public readonly via = new ViaField(this);

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(PppProcessor);
  }

  public getViaEntity(): InterfaceEntityType | null {
    const via = this.via.readConfig();

    return via ? this.getEntityByName(via) : null;
  }

  public override getTypeInfo(): EntityTypeInfo {
    return this.getTypeInfoWithVisited(new Set());
  }

  private getTypeInfoWithVisited(visited: Set<string>): EntityTypeInfo {
    const nextVisited = new Set(visited);

    nextVisited.add(this.name);

    const parts: EntityTypeInfo['parts'] = [];

    if (this.isComplexIspPart()) {
      const via = this.getViaEntity();

      if (via && !nextVisited.has(via.name)) {
        const viaInfo = via instanceof TunnelEntity
          ? via.getTypeInfoWithVisited(nextVisited)
          : via.getTypeInfo();

        parts.push(...viaInfo.parts);
      }
    }

    parts.push(...super.getTypeInfo().parts);

    return {parts};
  }

  private isComplexIspPart(): boolean {
    return this.roles.hasRole(NETWORK_ROLE.INET);
  }
}
