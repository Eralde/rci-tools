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
import {Wireguard} from './wireguard.capability';
import {WireguardEntity} from './wireguard.entity';

declare module '@rci-tools/interfaces' {
  interface EntityRegistry {
    WireguardEntity: WireguardEntity;
    AppVlanEntity: AppVlanEntity;
  }

  interface EntityStatusRegistry {
    WG_NO_HANDSHAKE: true;
  }

  interface InterfaceTypeRegistry {
    Wireguard: true;
  }
}

export const wireguardResolver: EntityResolver = {
  id: 'app:wireguard',
  priority: 50,
  match: (dto) => dto.show['type'] === 'Wireguard',
  ctor: WireguardEntity,
};

export const appPlugin: ModelPlugin = {
  name: 'app',
  entities: [wireguardResolver],
  replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
};

export type AppEntityKeysCheck = AssertNever<KeyMismatches<InterfaceEntityType>>;

class MisplacedEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly wg: Wireguard = this.use(new Wireguard(this));
}

// @ts-expect-error a capability stored under another key fails the check
export type MisplacedKeysCheck = AssertNever<KeyMismatches<InterfaceEntityType | MisplacedEntity>>;
