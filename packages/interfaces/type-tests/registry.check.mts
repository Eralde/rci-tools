import {
  BridgeEntity,
  Creatable,
  DEVICE_INTERFACE_TYPE,
  InterfaceEntity,
  Ipv4,
  Roles,
  VlanEntity,
  replaceEntityClass,
} from '@rci-tools/interfaces';
import type {
  AssertNever,
  CoreEntityStatus,
  CoreInterfaceType,
  DeviceInterfaceType,
  EntityResolver,
  EntityStatus,
  EntityStatusInfo,
  EntityTypePart,
  InterfaceCollection,
  InterfaceTrait,
  InterfaceEntityType,
  KeyMismatches,
  ModelPlugin,
} from '@rci-tools/interfaces';

class WireguardEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 = this.use(new Ipv4(this));
  public readonly wgOnly = true;
}

class UnregisteredEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly unregisteredOnly = true;
}

class AppBridgeEntity extends BridgeEntity {
  public readonly appField: Ipv4 = this.use(new Ipv4(this));
}

class UnregisteredAppBridgeEntity extends BridgeEntity {
  public readonly appField: Ipv4 = this.use(new Ipv4(this));
}

class AppVlanEntity extends VlanEntity {}

class RegisteredCreatableEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly creatableOnly = true;
}

class UnregisteredCreatableEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly unregisteredCreatableOnly = true;
}

class MisplacedEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly appField: Ipv4 = this.use(new Ipv4(this));
}

declare module '@rci-tools/interfaces' {
  interface EntityRegistry {
    WireguardEntity: WireguardEntity;
    AppBridgeEntity: AppBridgeEntity;
    RegisteredCreatableEntity: RegisteredCreatableEntity;
    junk: string;
    obj: {roles: number};
  }

  interface InterfaceTypeRegistry {
    MwsMobile: true;
  }

  interface EntityStatusRegistry {
    WG_NO_HANDSHAKE: true;
  }
}

declare const coreOnlyStatusLabels: Record<CoreEntityStatus, string>;

// @ts-expect-error exhaustive consumer maps include app statuses
export const statusLabels: Record<EntityStatus, string> = coreOnlyStatusLabels;

export const renderAppStatus = (status: Exclude<EntityStatus, CoreEntityStatus>): string => {
  switch (status) {
    case 'WG_NO_HANDSHAKE': {
      return 'Wireguard handshake';
    }
    default: {
      const exhaustive: never = status;

      return exhaustive;
    }
  }
};

export const renderUnhandledAppStatus = (status: Exclude<EntityStatus, CoreEntityStatus>): string => {
  switch (status) {
    default: {
      // @ts-expect-error a never default fails while an app status has no case
      const exhaustive: never = status;

      return exhaustive;
    }
  }
};

export const wireguardStatus: EntityStatusInfo['status'] = 'WG_NO_HANDSHAKE';

// @ts-expect-error app status spelling remains exact
export const misspelledWireguardStatus: EntityStatusInfo['status'] = 'WG_NO_HANDSHAK';

declare const coreInterfaceLabels: Record<CoreInterfaceType, string>;

// @ts-expect-error exhaustive consumer maps include app interface types
export const interfaceLabels: Record<DeviceInterfaceType, string> = coreInterfaceLabels;

export const wireguardPart: EntityTypePart = 'Wireguard';
export const mwsMobilePart: EntityTypePart = 'MwsMobile';

export const savedTraits: InterfaceTrait[] = ['MwsMobile', 'XGigabitEthernet', 'XGigabitEthernetPort'];

export const wireguardResolver: EntityResolver = {
  id: 'app:wireguard',
  priority: 1,
  match: () => true,
  ctor: WireguardEntity,
};

export const unregisteredResolver: EntityResolver = {
  id: 'app:unregistered',
  priority: 1,
  match: () => true,
  // @ts-expect-error register app entity classes before using them in resolvers
  ctor: UnregisteredEntity,
};

// @ts-expect-error non-entity registry members are removed by EntityShape
export const invalidStringEntity: InterfaceEntityType = 'junk';

// @ts-expect-error objects with a roles-like property are not entities
export const invalidObjectEntity: InterfaceEntityType = {roles: 1};

export const verifyNavigation = (
  collection: InterfaceCollection,
  entity: InterfaceEntity,
  roles: Roles,
): void => {
  const foundByCollection = collection.get('Wireguard0');

  if (foundByCollection && 'wgOnly' in foundByCollection) {
    const narrowed: WireguardEntity = foundByCollection;

    void narrowed;
  }

  const foundByName = entity.getEntityByName('Wireguard0');

  if (foundByName && 'wgOnly' in foundByName) {
    const narrowed: WireguardEntity = foundByName;

    void narrowed;
  }

  const roleOwner = roles.getRoleOwner();

  if (roleOwner && 'wgOnly' in roleOwner) {
    const narrowed: WireguardEntity = roleOwner;

    void narrowed;
  }

  for (const related of entity.deviceEntities) {
    if ('wgOnly' in related) {
      const narrowed: WireguardEntity = related;

      void narrowed;
    }
  }
};

declare const LABELS: Record<DeviceInterfaceType, string>;

export const getTypeLabel = (entity: InterfaceEntityType): string => {
  const type = entity.type;

  if (type === 'MwsMobile' || type === DEVICE_INTERFACE_TYPE.Wireguard) {
    return type;
  }

  // @ts-expect-error open type strings need a label-table guard
  const directLabel = LABELS[type];

  if (type in LABELS) {
    return LABELS[type as DeviceInterfaceType];
  }

  return directLabel;
};

declare const collection: InterfaceCollection;

// @ts-expect-error a registered app entity without a creatable lifecycle cannot be created
collection.create(WireguardEntity);

export const registeredCreatableDraft: RegisteredCreatableEntity = collection.create(RegisteredCreatableEntity);

// @ts-expect-error an unregistered creatable entity is not part of the creatable list
collection.create(UnregisteredCreatableEntity);

export const createReplacementVlan = (items: InterfaceCollection): VlanEntity => {
  return items.create(AppVlanEntity);
};

export const replacementPlugin: ModelPlugin = {
  name: 'app',
  entities: [wireguardResolver],
  replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
};

export type CoreRegistryKeyCheck = AssertNever<KeyMismatches<Exclude<InterfaceEntityType, AppBridgeEntity>>>;

// @ts-expect-error a registered replacement subclass with a misplaced capability is included in the union
export type RegisteredReplacementKeyCheck = AssertNever<KeyMismatches<InterfaceEntityType>>;

export type LocalUnionKeyCheck =
  // @ts-expect-error local entity unions still expose capability key mismatches
  AssertNever<KeyMismatches<Exclude<InterfaceEntityType, AppBridgeEntity> | MisplacedEntity>>;

export const verifyRegisteredReplacementNarrowing = (items: InterfaceCollection): void => {
  const entity = items.get('Bridge0');

  if (entity && 'appField' in entity) {
    const replacement: AppBridgeEntity = entity;
    const field: Ipv4 = entity.appField;

    void replacement;
    void field;
  }
};

export const verifyUnregisteredReplacementLimit = (
  entity: Exclude<InterfaceEntityType, AppBridgeEntity>,
): void => {
  if ('appField' in entity) {
    // @ts-expect-error an unregistered replacement twin is not recovered as its class by the in-guard
    const field: Ipv4 = entity.appField;

    void field;
  }
};

declare const unregisteredReplacementTwin: UnregisteredAppBridgeEntity;

export const unregisteredReplacementIsStructurallyAValidBase = (entity: BridgeEntity): void => {
  const replacement: BridgeEntity = unregisteredReplacementTwin;

  void entity;
  void replacement;
};
