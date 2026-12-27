import type {EntityCore} from '../../entity-core';
import {type NetworkRole} from '../../rci';

export class IpvcRolesField {
  constructor(
    protected entity: EntityCore,
  ) {
  }

  public readConfig(): NetworkRole[] {
    const ipvc: unknown = this.entity.dto.sc?.['ipvc'];
    const role = typeof ipvc === 'object' && ipvc !== null && 'role' in ipvc ? ipvc.role : undefined;

    // eslint-disable-next-line @typescript-eslint/no-base-to-string -- Runtime replies may contain non-string role values.
    return String(role ?? '')
      .split(',')
      .filter(Boolean)
      .map((item) => item as NetworkRole);
  }

  public hasAnyRole(): boolean {
    return this.readConfig().length > 0;
  }

  public hasRole(role: NetworkRole): boolean {
    return this.readConfig().includes(role);
  }
}
