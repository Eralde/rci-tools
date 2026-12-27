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
    const {leaving, coming} = scalarListDifference(this.getScalarList(), roles);
    const changed = [
      ...leaving.map((role) => ({...toItem(role), ...NO_COMMAND})),
      ...coming.map(toItem),
    ];

    return changed.length === 0 ? [] : this.makeItemQueries(changed);
  }

  public override addOne(item: RoleItem): RciQuery[] {
    if (item.ifor !== undefined) {
      this.warnProtectedRoleWrite();

      return [];
    }

    return super.addOne(item);
  }

  public override deleteOne(item: RoleItem): RciQuery[] {
    if (item.ifor !== undefined) {
      this.warnProtectedRoleWrite();

      return [];
    }

    return super.deleteOne(item);
  }

  public override writeConfig(items: RoleItem[]): RciQuery[] {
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

  private warnProtectedRoleWrite(): void {
    this.entity.ctx.logger.warning(
      `${this.entity.name}: RoleListField cannot change role entries assigned by another interface`,
    );
  }
}
