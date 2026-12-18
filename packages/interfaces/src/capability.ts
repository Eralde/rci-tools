import type {Constructable} from './rci';
import type {LayerProcessor} from './entity-status';
import type {InterfaceEntity} from './entity/interface.entity';

declare const capabilityKey: unique symbol;

export abstract class Capability<K extends string = string> {
  declare public readonly [capabilityKey]: K;
  public readonly processor?: Constructable<LayerProcessor>;
}

export type KeyOf<C> = C extends Capability<infer K> ? K : never;

export type CapabilityClass<C extends Capability = Capability> = (abstract new(...args: any[]) => C) & {
  readonly key: KeyOf<C>;
};

export type With<CC extends CapabilityClass<any>> =
  & InterfaceEntity
  & Readonly<Record<KeyOf<InstanceType<CC>>, InstanceType<CC>>>;

export const has = <C extends Capability>(
  entity: InterfaceEntity,
  Cap: CapabilityClass<C>,
): entity is InterfaceEntity & Readonly<Record<KeyOf<C>, C>> => entity.get(Cap) !== undefined;

export type KeyMismatches<E> = E extends unknown ? {
    [P in keyof E]-?: NonNullable<E[P]> extends Capability<infer K> ? ([K] extends [P] ? never : P)
      : never;
  }[keyof E]
  : never;

export type AssertNever<T extends never> = T;

export type EntityKeys<E> = E extends unknown ? keyof E : never;

export type CapabilityKeys<M> = {
  [N in keyof M]: M[N] extends CapabilityClass<infer C> ? KeyOf<C> : never;
}[keyof M];
