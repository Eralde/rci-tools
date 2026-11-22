import type {ModelContext} from '../context';
import type {BaseField} from './_base.field';

export interface FieldRequirement {
  isFulfilled(context: ModelContext, field: BaseField<any>): boolean;
}

export const feature = (name: string): FieldRequirement => ({
  isFulfilled: (context) => context.hasFeature(name),
});

export const component = (name: string): FieldRequirement => ({
  isFulfilled: (context) => context.isComponentInstalled(name),
});

export const custom = <ValueType>(check: (field: BaseField<ValueType>) => boolean): FieldRequirement => ({
  isFulfilled: (_context, field) => check(field as BaseField<ValueType>),
});

export const unavailable = (): FieldRequirement => ({
  isFulfilled: () => false,
});
