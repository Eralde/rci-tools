import {
  type AssertNever,
  type EntityResolver,
  InterfaceEntity,
  type InterfaceEntityType,
  type KeyMismatches,
  type ModelPlugin,
  Roles,
  VlanEntity,
  replaceEntityClass,
} from '@rci-tools/interfaces';
import {AppVlanEntity} from './app-vlan.entity';
import {Mws} from './mws.capability';
import {MwsMobileEntity} from './mws-mobile.entity';

declare module '@rci-tools/interfaces' {
  interface EntityRegistry {
    MwsMobileEntity: MwsMobileEntity;
    AppVlanEntity: AppVlanEntity;
  }

  interface EntityStatusRegistry {
    MWS_NO_LINK: true;
  }

  interface InterfaceTypeRegistry {
    MwsMobile: true;
  }
}

export const mwsMobileResolver: EntityResolver = {
  id: 'app:mws-mobile',
  priority: 50,
  match: (dto) => dto.show['type'] === 'MwsMobile',
  ctor: MwsMobileEntity,
};

export const appPlugin: ModelPlugin = {
  name: 'app',
  entities: [mwsMobileResolver],
  replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
};

export type AppEntityKeysCheck = AssertNever<KeyMismatches<InterfaceEntityType>>;

class MisplacedEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly wrong: Mws = this.use(new Mws(this));
}

// @ts-expect-error a capability stored under another key fails the check
export type MisplacedKeysCheck = AssertNever<KeyMismatches<InterfaceEntityType | MisplacedEntity>>;
