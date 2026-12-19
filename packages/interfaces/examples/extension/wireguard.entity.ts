import {InterfaceEntity, Ipv4, Roles} from '@rci-tools/interfaces';
import {Wireguard} from './wireguard.capability';

export class WireguardEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 = this.use(new Ipv4(this));
  public readonly wireguard: Wireguard = this.use(new Wireguard(this));
}
