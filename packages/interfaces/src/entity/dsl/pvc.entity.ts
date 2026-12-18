import {Igmp} from '../../capabilities/igmp';
import {DslLink} from '../../capabilities/dsl-link';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {Creatable} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import {
  type EntityDto,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
} from '../../entity-model.types';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {MacAddressField} from '../../fields';
import {InterfaceEntity} from '../interface.entity';

export class PvcEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Pvc;
  public readonly dsl = this.use(new DslLink(this, {ipvc: null}));
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
  }
}

export const isPvcEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is PvcEntity => {
  return entity instanceof PvcEntity;
};
