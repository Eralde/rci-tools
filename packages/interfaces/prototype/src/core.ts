// Prototype of variant A: one base class + capability objects.
import type {EntityDto} from '@old';
import {StringField} from './fields';

declare const capabilityKey: unique symbol;

export type { EntityDto };

export abstract class Capability<K extends string = string> {
  // Type-only key; each concrete capability declares matching static key.
  public declare readonly [capabilityKey]: K;

  // Status processor contributed by the capability (a name in this prototype)
  public readonly processor?: string;
}

export type KeyOf<C> = C extends Capability<infer K> ? K : never;

export type CapabilityClass<C extends Capability = Capability> = (abstract new(...args: any[]) => C) & {
  readonly key: KeyOf<C>;
};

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

export abstract class InterfaceEntity {
  public readonly dto: EntityDto;
  public readonly name: string;
  public readonly type: string;

  // NB: no parameter properties + field initializers that read them (TS2729).
  // Fields that need `dto` are assigned in the constructor body.
  public readonly description: StringField;

  protected readonly processors: string[] = ['ConfLayerProcessor'];
  #collection: readonly InterfaceEntity[] = [];

  constructor(dto: EntityDto) {
    this.dto = dto;
    this.name = String(dto.show?.['id'] ?? '');
    this.type = String(dto.show?.['type'] ?? '');
    this.description = new StringField(this, 'description');
  }

  public get collection(): readonly InterfaceEntity[] {
    return this.#collection;
  }

  // Called once by the model after all entities of a collection are constructed
  public attach(collection: readonly InterfaceEntity[]): void {
    this.#collection = collection;
  }

  protected use<C extends Capability>(cap: C): C {
    if (cap.processor) {
      this.processors.push(cap.processor);
    }

    return cap;
  }

  // The entity property is the source of truth; subclasses still pass instanceof.
  public get<C extends Capability>(Cap: CapabilityClass<C>): C | undefined {
    const value = (this as unknown as Record<string, unknown>)[Cap.key];

    return value instanceof Cap ? value : undefined;
  }

  public getProcessors(): readonly string[] {
    return this.processors;
  }

  public getEntityByName(name: string): InterfaceEntity | null {
    return this.#collection.find((e) => e.name === name) ?? null;
  }
}

export type With<CC extends CapabilityClass<any>> =
  & InterfaceEntity
  & { readonly [K in KeyOf<InstanceType<CC>>]: InstanceType<CC> };

export function has<C extends Capability>(
  e: InterfaceEntity,
  Cap: CapabilityClass<C>,
): e is InterfaceEntity & { readonly [K in KeyOf<C>]: C } {
  return e.get(Cap) !== undefined;
}
