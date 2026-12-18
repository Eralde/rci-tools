import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {Igmp} from '../../capabilities/igmp';
import {DslLink} from '../../capabilities/dsl-link';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {IpvcDeletable} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import type {ModelContext} from '../../context';
import {interlayerLists, type InterfaceCollection} from '../../collection';
import {DslIspProfileField, IpvcField, MacAddressField, OpmodeField, StringField} from '../../fields';
import {
  type EntityDto,
  type EntityTypeInfo,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
  showData,
} from '../../entity-model.types';
import {DslProcessor, UsbProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';
import {IpvcEntity, getIpvcTypeInfo} from './ipvc.entity';
import {NETWORK_ROLE, type NetworkRole} from '../../rci';

class DslRoles extends Roles {
  protected readonly ipvc: IpvcField | null;

  constructor(entity: InterfaceEntity, deps: {ipvc: IpvcField | null}) {
    super(entity);

    this.ipvc = deps.ipvc;
  }

  public override getRoles(): NetworkRole[] {
    return this.ipvc?.roles.readConfig() ?? [];
  }
  public override getChangeRoleQuery(_roles: NetworkRole[]): RciQuery[] {
    this.entity.ctx.logger.warning('DslEntity.getChangeRoleQuery: assign role via the "interface ipvc" interlayer!');

    return [];
  }
  public override hasAnyRole(): boolean {
    return Boolean(this.ipvc?.roles.hasAnyRole());
  }
  public override hasRole(role: NetworkRole): boolean {
    return Boolean(this.ipvc?.roles.hasRole(role));
  }
  public override hasRoleOwner(): boolean {
    return false;
  }
  public override getRoleOwner(): InterfaceEntityType | null {
    return null;
  }
}

/** Main DSL interface (Dsl0 or UsbDsl0), including its line settings and status. */
export class DslEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Dsl;
  public readonly isIpvc = _.some(interlayerLists(this).ipvc, (item) => item.id === this.name);
  public readonly ipvc = this.isIpvc ? new IpvcField(this) : null;
  public readonly dsl = this.use(new DslLink(this, {ipvc: this.ipvc}));
  public readonly roles: DslRoles = this.use(new DslRoles(this, {ipvc: this.ipvc}));
  public readonly lifecycle = this.isIpvc ? this.use(new IpvcDeletable(this)) : undefined;
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly operatingMode = new OpmodeField(this);
  public readonly ispProfile = new DslIspProfileField(this);
  public readonly carrier = new StringField(this, 'vdsl.carrier');

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(DslProcessor);

    if (this.name.startsWith('UsbDsl')) { this.plugProcessor(UsbProcessor); }
  }

  public static toDslLevel(value: string): string {
    return value === 'NA' || !value ? '-' : value.split(' ')[0] ?? '-';
  }

  public isCableDown(): boolean {
    const show = showData(this.dto);

    return (show?.line ?? 'down') === 'down' || Number(show?.['no-carrier'] ?? 0) > 0;
  }
  public isCablePlugged(): boolean {
    return !this.isCableDown();
  }
  public isCableDiagnosticsAvailable(): boolean {
    return false;
  }

  public getIpvcList(): Array<IpvcEntity | DslEntity> {
    return this.deviceEntities.filter((entity) =>
      entity.name === this.name ? this.isIpvc : entity instanceof IpvcEntity
    ) as Array<IpvcEntity | DslEntity>;
  }
  public getIpvcByRole(role: NetworkRole): Array<IpvcEntity | DslEntity> {
    return this.getIpvcList().filter((ipvc) => ipvc.roles.hasRole(role));
  }
  public getIpvcByExcludeRole(role: NetworkRole): Array<IpvcEntity | DslEntity> {
    return this.getIpvcList().filter((ipvc) => !ipvc.roles.hasRole(role));
  }

  public getCurrentOpmode(): string {
    return String(showData(this.dto)?.opmode);
  }

  private isInetIpvc(): boolean {
    return this.isIpvc && this.roles.hasRole(NETWORK_ROLE.INET);
  }

  public override getTypeInfo(): EntityTypeInfo {
    return this.isInetIpvc() ? getIpvcTypeInfo(this) : {parts: [this.type]};
  }
}

export const isDslEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is DslEntity => {
  return entity.type === DEVICE_INTERFACE_TYPE.Dsl || entity.type === DEVICE_INTERFACE_TYPE.UsbDsl;
};
