import type {InterfaceEntityType} from '../entity-model.types';
import type {NetworkRole} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {unavailable} from '../fields/requirements';
import {RoleListField} from '../fields/list/role.list.field';

export class Roles extends Capability<'roles'> {
  public static readonly key = 'roles';
  public readonly own: RoleListField;
  protected readonly entity: InterfaceEntity;

  constructor(entity: InterfaceEntity, readOnly: boolean = false) {
    super();

    this.entity = entity;
    this.own = new RoleListField(entity, readOnly ? {requires: [unavailable()]} : {});
  }

  public getRoles(): NetworkRole[] {
    return this.own.readConfig().map((item) => item.role);
  }

  public hasAnyRole(): boolean {
    return this.getRoles().length > 0;
  }

  public hasRole(role: NetworkRole): boolean {
    return this.getRoles().includes(role);
  }

  public hasRoleOwner(): boolean {
    const ifor = this.getRoleOwnerName();

    return Boolean(ifor && this.entity.deviceEntities.some((item) => item.name === ifor));
  }

  public getRoleOwner(): InterfaceEntityType | null {
    const ifor = this.getRoleOwnerName();

    return ifor ? this.entity.getEntityByName(ifor) : null;
  }

  protected getRoleOwnerName(): string {
    const role = this.own.readConfig().find((item) => item.ifor);

    return role?.ifor ?? '';
  }
}
