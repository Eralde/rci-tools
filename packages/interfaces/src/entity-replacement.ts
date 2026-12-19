import type {InterfaceCollection} from './collection';
import type {InterfaceEntityType} from './entity-model.types';
import type {Constructable} from './rci';

const entityClassReplacement: unique symbol = Symbol('entityClassReplacement');

/** Opaque record returned by `replaceEntityClass()`; carry it in `ModelPlugin.replace`. */
export interface EntityClassReplacement {
  readonly [entityClassReplacement]: true;
}

interface EntityClassReplacementDetails {
  base: Constructable<InterfaceEntityType>;
  sub: Constructable<InterfaceEntityType>;
}

interface EntityClassReplacementRecord extends EntityClassReplacement, EntityClassReplacementDetails {}

const replacementDetails = new WeakMap<EntityClassReplacement, EntityClassReplacementRecord>();

const entityClassResolvers = new WeakMap<
  InterfaceCollection,
  (EntityClass: Constructable<InterfaceEntityType>) => Constructable<InterfaceEntityType>
>();

/** Wherever the model would build `base`, it builds `sub`. Throws when `sub` is not a subclass of `base`. */
export const replaceEntityClass = <B extends InterfaceEntityType, S extends B>(
  base: Constructable<B>,
  sub: Constructable<S>,
): EntityClassReplacement => {
  if (!(sub.prototype instanceof base)) {
    throw new Error(`replaceEntityClass: ${sub.name} does not extend ${base.name}`);
  }

  const replacement = Object.freeze({[entityClassReplacement]: true, base, sub}) as EntityClassReplacementRecord;

  replacementDetails.set(replacement, replacement);

  return replacement;
};

export const isEntityClassReplacement = (value: unknown): value is EntityClassReplacement => {
  return typeof value === 'object' && value !== null && replacementDetails.has(value as EntityClassReplacement);
};

export const readEntityClassReplacement = (
  replacement: EntityClassReplacement,
): EntityClassReplacementDetails => {
  const details = replacementDetails.get(replacement);

  if (!details) {
    throw new Error('Entity class replacement was not made by replaceEntityClass()');
  }

  return details;
};

export const bindEntityClassResolver = (
  collection: InterfaceCollection,
  resolveClass: (EntityClass: Constructable<InterfaceEntityType>) => Constructable<InterfaceEntityType>,
): void => {
  entityClassResolvers.set(collection, resolveClass);
};

export const resolveCollectionEntityClass = <T extends InterfaceEntityType>(
  collection: InterfaceCollection,
  EntityClass: Constructable<T>,
): Constructable<T> => {
  const resolveClass = entityClassResolvers.get(collection);

  if (!resolveClass) {
    return EntityClass;
  }

  return resolveClass(EntityClass) as Constructable<T>;
};
