import type {RciQuery} from '@rci-tools/core';
import {NO_COMMAND, makeConfigurationQueries} from '@old';
import type {InterfaceEntity} from './core';

const getPath = (obj: unknown, path: string): unknown => {
  return path.split('.').reduce<unknown>((acc, key) => {
    return acc !== null && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined;
  }, obj);
};

export abstract class BaseField<V> {
  // Baseline is captured lazily on first use instead of a delayed init action.
  // Safe because `dto` is an immutable snapshot.
  #baseline: {value: V} | undefined;

  constructor(
    protected readonly entity: InterfaceEntity,
    protected readonly writePath: string,
    protected readonly readPath: string = `sc.${writePath}`,
  ) {}

  protected abstract getDefaultValue(): V;

  public readConfig(): V {
    return (getPath(this.entity.dto, this.readPath) as V | undefined) ?? this.getDefaultValue();
  }

  protected get baseline(): V {
    this.#baseline ??= {value: this.readConfig()};

    return this.#baseline.value;
  }

  public writeConfig(value: V): RciQuery[] {
    if (JSON.stringify(this.baseline) === JSON.stringify(value)) {
      return [];
    }

    return this.getValueChangingQuery(value);
  }

  protected abstract getValueChangingQuery(value: V): RciQuery[];
}

export class StringField extends BaseField<string> {
  protected getDefaultValue(): string {
    return '';
  }

  public override readConfig(): string {
    return String(super.readConfig());
  }

  protected getValueChangingQuery(value: string): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, this.writePath, value || NO_COMMAND);
  }
}
