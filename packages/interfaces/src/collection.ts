import type {ModelContext} from './context';
import {
  type CreatableEntityType,
  DEVICE_INTERFACE_TYPE,
  type InterfaceEntityType,
  type IpoeListItem,
  type IpvcListItem,
  type RegisteredCreatableEntityType,
} from './entity-model.types';
import {getNextName} from './helpers';
import {type Constructable} from './rci';
import {markAsDraft} from './entity/draft-registry';
import type {EntityCore} from './entity-core';
import {resolveCollectionEntityClass} from './entity-replacement';

export interface CreateEntityOptions {
  parent?: InterfaceEntityType | null;
  index?: number | null;
}

export interface InterfaceCollectionOptions {
  ctx: ModelContext;
  ipoe?: readonly IpoeListItem[];
  ipvc?: readonly IpvcListItem[];
}

export const deviceEntitiesFor = (entity: Pick<EntityCore, 'collection'>): readonly InterfaceEntityType[] => {
  return entity.collection?.deviceEntities ?? [];
};

export const findDeviceEntity = (
  entity: Pick<EntityCore, 'collection'>,
  name: string,
): InterfaceEntityType | null => {
  return entity.collection?.get(name) ?? null;
};

export const interlayerLists = (
  entity: Pick<EntityCore, 'collection'>,
): {ipoe: readonly IpoeListItem[]; ipvc: readonly IpvcListItem[]} => {
  return {
    ipoe: entity.collection?.ipoe ?? [],
    ipvc: entity.collection?.ipvc ?? [],
  };
};

const hasCreationQueries = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return typeof (value as {makeCreationQueries?: unknown}).makeCreationQueries === 'function';
};

export class InterfaceCollection implements Iterable<InterfaceEntityType> {
  public readonly ctx: ModelContext;
  public readonly ipoe: readonly IpoeListItem[];
  public readonly ipvc: readonly IpvcListItem[];
  #entities: InterfaceEntityType[] = [];
  #byName = new Map<string, InterfaceEntityType>();

  public get entities(): readonly InterfaceEntityType[] {
    return this.#entities;
  }

  public get deviceEntities(): readonly InterfaceEntityType[] {
    return this.#entities.filter((entity) => !entity.isDraft);
  }

  public get size(): number {
    return this.#entities.length;
  }

  /** @internal The model builds response entities with their collection reference. */
  constructor(
    options: InterfaceCollectionOptions,
    initialize?: (collection: InterfaceCollection) => readonly InterfaceEntityType[],
  ) {
    this.ctx = options.ctx;
    this.ipoe = options.ipoe ?? [];
    this.ipvc = options.ipvc ?? [];

    initialize?.(this).forEach((entity) => this.#add(entity));
  }

  public get(name: string): InterfaceEntityType | null {
    return this.#byName.get(name) ?? null;
  }

  public [Symbol.iterator](): Iterator<InterfaceEntityType> {
    return this.#entities[Symbol.iterator]();
  }

  public create<T extends CreatableEntityType | RegisteredCreatableEntityType>(
    EntityClass: Constructable<T>,
    {parent = null, index = null}: CreateEntityOptions = {},
  ): T {
    const deviceType: unknown = Reflect.get(EntityClass, 'DEVICE_TYPE');

    if (typeof deviceType !== 'string' || deviceType.length === 0) {
      throw new Error(`Cannot create ${EntityClass.name}: it has no static DEVICE_TYPE`);
    }

    const type = deviceType;
    const usedNames = this.#entities
      .filter((entity) => String(entity.type) === type)
      .filter((entity) => !parent || entity.name.startsWith(parent.name))
      .map((entity) => entity.name);
    const startIndex = type === DEVICE_INTERFACE_TYPE.Vlan ? 1 : 0;
    const prefix = parent ? `${parent.name}/` : '';
    const id = index !== null ? `${prefix}${type}${index}` : getNextName(type, usedNames, {prefix, startIndex});

    if (usedNames.includes(id)) {
      throw new Error(`Can't create ${type} entity with used index = ${index}`);
    }

    const DraftEntityClass = resolveCollectionEntityClass(this, EntityClass);
    const entity = new DraftEntityClass({sc: {}, show: {type, id}}, this.ctx, this);

    if (!hasCreationQueries(Reflect.get(entity, 'lifecycle'))) {
      throw new Error(`Cannot create ${EntityClass.name}: lifecycle has no makeCreationQueries()`);
    }

    markAsDraft(entity);
    entity.attach(this);
    this.#add(entity);

    return entity;
  }

  public discard(draft: InterfaceEntityType): void {
    if (!draft.isDraft) {
      throw new Error(`Cannot discard entity "${draft.name}" because it was read from the device`);
    }

    if (!this.#entities.includes(draft)) {
      return;
    }

    const entitiesToDiscard = this.#entities.filter((entity) =>
      entity === draft || (entity.isDraft && entity.name.startsWith(`${draft.name}/`))
    );

    entitiesToDiscard.forEach((entity) => {
      this.#remove(entity);
      entity.attach(null);
    });
  }

  #add(entity: InterfaceEntityType): void {
    this.#entities.push(entity);

    if (!entity.isDraft) {
      this.#byName.set(entity.name, entity);
    }
  }

  #remove(entity: InterfaceEntityType): void {
    const index = this.#entities.indexOf(entity);

    if (index >= 0) {
      this.#entities.splice(index, 1);
    }

    if (this.#byName.get(entity.name) === entity) {
      this.#byName.delete(entity.name);
    }
  }
}
