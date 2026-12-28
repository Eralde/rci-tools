import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {NO_COMMAND, type NetworkRole} from '../../rci';
import type {FieldOptions} from '../_base.field';
import {ObjectListField} from './object.list.field';
import type {RciListType} from './list.types';
import {scalarListDifference} from './scalar-list-difference';

export interface RoleItem {
  role: NetworkRole;
  ifor?: string;
}

const toItem = (role: NetworkRole): RoleItem => ({role});
const toRole = (item: RoleItem): NetworkRole => item.role;

export class RoleListField extends ObjectListField<RoleItem, NetworkRole> {
  constructor(entity: EntityCore, options: FieldOptions<RciListType<RoleItem>> = {}) {
    super(entity, toItem, toRole, 'role', options);
  }

  public override getScalarList(): NetworkRole[] {
    return this.readConfig()
      .filter((item) => item.ifor === undefined)
      .map(toRole);
  }

  public override setScalarList(roles: NetworkRole[]): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    const {leaving, coming} = scalarListDifference(this.getScalarList(), roles);
    const assignedRoles = this.readConfig()
      .filter((item) => item.ifor !== undefined)
      .map(toRole);

    const protectedRole = leaving.find((role) => assignedRoles.includes(role));

    if (protectedRole !== undefined) {
      this.warnProtectedRoleWrite(protectedRole);

      return [];
    }

    const changed = [
      ...leaving.map((role) => ({...toItem(role), ...NO_COMMAND})),
      ...coming.map(toItem),
    ];

    return changed.length === 0 ? [] : this.makeItemQueries(changed);
  }

  public override addOne(item: RoleItem): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (item.ifor !== undefined) {
      this.warnProtectedRoleWrite();

      return [];
    }

    return super.addOne(item);
  }

  public override deleteOne(item: RoleItem): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (item.ifor !== undefined) {
      this.warnProtectedRoleWrite();

      return [];
    }

    return this.setScalarList(this.getScalarList().filter((role) => role !== item.role));
  }

  public override writeConfig(items: RoleItem[]): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    const currentAssigned = this.readConfig().filter((item) => item.ifor !== undefined);
    const requestedAssigned = items.filter((item) => item.ifor !== undefined);

    if (_.xorWith(currentAssigned, requestedAssigned, _.isEqual).length > 0) {
      this.warnProtectedRoleWrite();

      return [];
    }

    return this.setScalarList(items.filter((item) => item.ifor === undefined).map(toRole));
  }

  public override deleteAll(): RciQuery[] {
    return this.setScalarList([]);
  }

  private warnProtectedRoleWrite(role?: NetworkRole): void {
    this.entity.ctx.logger.warning(
      role === undefined
        ? `${this.entity.name}: RoleListField cannot change role entries assigned by another interface`
        : `${this.entity.name}: RoleListField cannot remove role ${role}: the device would also remove the entry assigned by another interface`,
    );
  }
}
