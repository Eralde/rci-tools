import {Creatable, Igmp, Ipv4, Ipv6, Isp, Roles, Wireguard} from '../capabilities';
import type {ModelContext} from '../context';
import type {InterfaceCollection} from '../collection';
import {type EntityDto, DEVICE_INTERFACE_TYPE} from '../entity-model.types';
import {WireguardProcessor} from '../entity-status';
import {InterfaceEntity} from './interface.entity';

/**
 * WireGuard interface. It keeps the capabilities of CommonEntity and adds IPv6, a writable MTU and
 * the WireGuard capability.
 */
export class WireguardEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Wireguard;
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 = this.use(new Ipv4(this));
  public readonly isp: Isp | undefined = this.hasTrait('Ip') ? this.use(new Isp(this, {ip: this.ip})) : undefined;
  public readonly igmp: Igmp = this.use(new Igmp(this));
  public readonly lifecycle: Creatable = this.use(new Creatable(this));
  public readonly ipv6: Ipv6 = this.use(new Ipv6(this));
  public readonly wireguard: Wireguard = this.use(new Wireguard(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WireguardProcessor);
  }
}
