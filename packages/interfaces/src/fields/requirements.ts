import type {ModelContext} from '../context';
import type {EntityCore} from '../entity-core';
import type {BaseField} from './_base.field';

export interface FieldRequirement {
  isFulfilled(context: ModelContext, field: BaseField<any, EntityCore>): boolean;
}

export const feature = (name: string): FieldRequirement => ({
  isFulfilled: (context) => context.hasFeature(name),
});

export const component = (name: string): FieldRequirement => ({
  isFulfilled: (context) => context.isComponentInstalled(name),
});

export const custom = <ValueType>(check: (field: BaseField<ValueType, EntityCore>) => boolean): FieldRequirement => ({
  isFulfilled: (_context, field) => check(field as BaseField<ValueType, EntityCore>),
});

export const unavailable = (): FieldRequirement => ({
  isFulfilled: () => false,
});
