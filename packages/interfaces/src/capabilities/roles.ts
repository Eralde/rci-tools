import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {InterfaceEntityType} from '../entity-model.types';
import {type GenericObject, type NetworkRole} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';

type RoleType = {role: NetworkRole; ifor?: string} | NetworkRole;

export class Roles extends Capability<'roles'> {
  public static readonly key = 'roles';
  protected readonly entity: InterfaceEntity;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
  }

  public getRoles(): NetworkRole[] {
    const roles = (this.entity.dto.sc as GenericObject & {role?: RoleType[]}).role ?? [];

    return roles.map((roleObj) => _.isString(roleObj) ? roleObj : roleObj.role);
  }

  public getChangeRoleQuery(roles: NetworkRole[]): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, {role: roles});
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
    const roles = this.entity.dto.sc['role'] as RoleType[] | null | undefined;
    const firstRole = roles?.[0];

    return String((typeof firstRole === 'object' && firstRole !== null ? firstRole.ifor : undefined) ?? '');
  }
}
