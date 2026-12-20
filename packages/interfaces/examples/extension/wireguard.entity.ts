import {
  type EntityDto,
  type InterfaceCollection,
  InterfaceEntity,
  Ipv4,
  Isp,
  type ModelContext,
  Roles,
} from '@rci-tools/interfaces';
import {Wireguard} from './wireguard.capability';
import {WireguardProcessor} from './wireguard.processor';

export class WireguardEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 = this.use(new Ipv4(this));
  public readonly isp: Isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly wireguard: Wireguard = this.use(new Wireguard(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WireguardProcessor);
  }
}
