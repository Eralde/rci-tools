import * as _ from 'lodash-es';
import type {EntityCore} from '../../entity-core';
import {type NetworkRole} from '../../rci';

export class IpvcRolesField {
  constructor(
    public entity: EntityCore,
  ) {
  }

  public readConfig(): NetworkRole[] {
    return _
      .chain(this.entity)
      .get('dto.sc.ipvc.role', '')
      .split(',')
      .map((item) => item as NetworkRole)
      .filter()
      .value();
  }

  public hasAnyRole(): boolean {
    return this.readConfig().length > 0;
  }

  public hasRole(role: NetworkRole): boolean {
    return this.readConfig().includes(role);
  }
}
