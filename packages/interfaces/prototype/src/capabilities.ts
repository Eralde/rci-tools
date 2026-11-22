import type {RciQuery} from '@rci-tools/core';
import {NO_COMMAND, makeConfigurationQueries} from '@old';
import {Capability, type InterfaceEntity, type With, has} from './core';
import {StringField} from './fields';

export class Ipv4 extends Capability<'ip'> {
  public static readonly key = 'ip';
  public override readonly processor = 'Ipv4LayerProcessor';

  public readonly gateway: StringField;

  constructor(private readonly entity: InterfaceEntity) {
    super();
    this.gateway = new StringField(entity, 'ip.gateway');
  }

  public getCurrentAddress(): string {
    return String(this.entity.dto.show?.['address'] ?? '');
  }

  public getCurrentMask(): string {
    return String(this.entity.dto.show?.['mask'] ?? '');
  }

  public isDefaultGateway(): boolean {
    return Boolean(this.entity.dto.show?.['defaultgw']);
  }

  // uses has() on the collection — the former `hasMixin(entity, IpTrait)`
  public hasConflictWith(): With<typeof Ipv4> | null {
    const conflict = (this.entity.dto.show?.['conflict'] as {interface?: string} | undefined)?.interface;

    return this.entity.collection.filter((e) => has(e, Ipv4)).find((e) => e.name === conflict) ?? null;
  }
}

type RoleItem = string | {role: string; ifor?: string};

export class Roles extends Capability<'roles'> {
  public static readonly key = 'roles';

  constructor(protected readonly entity: InterfaceEntity) {
    super();
  }

  public getRoles(): string[] {
    const roles = (this.entity.dto.sc?.['role'] ?? []) as RoleItem[];

    return roles.map((item) => typeof item === 'string' ? item : item.role);
  }

  public hasRole(role: string): boolean {
    return this.getRoles().includes(role);
  }

  public hasAnyRole(): boolean {
    return this.getRoles().length > 0;
  }

  public getRoleOwner(): InterfaceEntity | null {
    const first = ((this.entity.dto.sc?.['role'] ?? []) as RoleItem[])[0];
    const ifor = typeof first === 'object' ? first.ifor ?? '' : '';

    return ifor ? this.entity.getEntityByName(ifor) : null;
  }

  public hasRoleOwner(): boolean {
    return this.getRoleOwner() !== null;
  }

  public getChangeRoleQuery(roles: string[]): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, {role: roles});
  }
}

// Entity-specific override of a capability: a subclass, still found by has(e, Roles)
export class PortRoles extends Roles {
  constructor(entity: InterfaceEntity, private readonly label: string) {
    super(entity);
  }

  public override getRoles(): string[] {
    if (this.entity.dto.sc?.['role'] !== undefined) {
      return super.getRoles();
    }

    return this.findIpoeOwner() ? ['inet'] : [];
  }

  public override getRoleOwner(): InterfaceEntity | null {
    if (this.entity.dto.sc?.['role'] !== undefined) {
      return super.getRoleOwner();
    }

    const owner = this.findIpoeOwner();

    return owner ? this.entity.getEntityByName(owner.id) : null;
  }

  private findIpoeOwner(): {id: string} | undefined {
    const list = (this.entity.dto.allIpoe ?? []) as Array<{id: string; 'inet-port'?: string}>;

    return list.find((ipoe) => ipoe['inet-port'] === this.label);
  }
}

export class Deletable extends Capability<'lifecycle'> {
  public static readonly key = 'lifecycle';

  constructor(protected readonly entity: InterfaceEntity) {
    super();
  }

  public makeDeletionQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, NO_COMMAND);
  }
}

export class Creatable extends Deletable {
  public makeCreationQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, {});
  }
}
