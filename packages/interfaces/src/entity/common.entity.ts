import {Igmp} from '../capabilities/igmp';
import {Ipv4} from '../capabilities/ipv4';
import {Deletable} from '../capabilities/lifecycle';
import {Roles} from '../capabilities/roles';
import type {EntityDto, InterfaceEntityType} from '../entity-model.types';
import type {ModelContext} from '../context';
import type {InterfaceCollection} from '../collection';
import {InterfaceEntity} from './interface.entity';

/**
 * This class represents any interface that does not have an entity class defined for itself.
 */
export class CommonEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this, {unavailable: ['mtu']}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly lifecycle = this.use(new Deletable(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
  }
}

export const isCommonEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is CommonEntity => {
  return entity instanceof CommonEntity;
};
