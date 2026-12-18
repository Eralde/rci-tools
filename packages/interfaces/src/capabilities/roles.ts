import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {InterfaceEntityType} from '../entity-model.types';
import type {NetworkRole} from '../rci';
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
    const roles: RoleType[] = _.get(this.entity, 'dto.sc.role', []);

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
    const ifor = String(_.get(this.entity.dto, 'sc.role[0].ifor', ''));

    return Boolean(ifor && this.entity.deviceEntities.some((item) => item.name === ifor));
  }

  public getRoleOwner(): InterfaceEntityType | null {
    const ifor = String(_.get(this.entity.dto, 'sc.role[0].ifor', ''));

    return ifor ? this.entity.getEntityByName(ifor) : null;
  }
}
