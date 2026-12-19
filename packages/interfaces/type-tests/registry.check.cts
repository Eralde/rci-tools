import {InterfaceEntity, Roles} from '@rci-tools/interfaces';
import type {
  CoreEntityStatus,
  EntityResolver,
  EntityStatus,
  InterfaceEntityType,
} from '@rci-tools/interfaces';

class CjsRegisteredEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly cjsOnly = true;
}

class CjsUnregisteredEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly unregisteredOnly = true;
}

declare module '@rci-tools/interfaces' {
  interface EntityRegistry {
    CjsRegisteredEntity: CjsRegisteredEntity;
  }

  interface EntityStatusRegistry {
    WG_NO_HANDSHAKE: true;
  }
}

declare const coreOnlyStatusLabels: Record<CoreEntityStatus, string>;

// @ts-expect-error require declarations include app statuses in EntityStatus
export const statusLabels: Record<EntityStatus, string> = coreOnlyStatusLabels;

export const registeredResolver: EntityResolver = {
  id: 'app:cjs',
  priority: 1,
  match: () => true,
  ctor: CjsRegisteredEntity,
};

export const unregisteredResolver: EntityResolver = {
  id: 'app:cjs-unregistered',
  priority: 1,
  match: () => true,
  // @ts-expect-error register app entity classes before using them in resolvers
  ctor: CjsUnregisteredEntity,
};

// @ts-expect-error strings are not entity classes
export const invalidEntity: InterfaceEntityType = 'not-an-entity';
