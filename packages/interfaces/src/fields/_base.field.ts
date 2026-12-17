import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {WritableField} from './_field.interface';
import type {FieldRequirement} from './requirements';

export type FieldOptions<ValueType> = Partial<{
  readPath: string;
  defaultValue: ValueType;
  /**
   * Requirements gate `writeConfig()` and field helpers that use `makeQueries()`.
   * Direct calls to `getValueChangingQuery()` do not check requirements.
   */
  requires: FieldRequirement[];
}>;

export abstract class BaseField<ValueType, E extends EntityCore = EntityCore> implements WritableField<ValueType> {
  protected readonly readPath: string;
  #baseline: {value: ValueType} | undefined;

  constructor(
    protected readonly entity: E,
    public readonly writePath: string,
    public readonly options: FieldOptions<ValueType> = {},
  ) {
    this.readPath = options.readPath ?? `sc.${writePath}`;
  }

  // `readConfig()` must not look up other entities: the collection is empty during construction and absent on direct
  // instances.
  protected get configValue(): Partial<ValueType> {
    this.#baseline ??= {value: this.readConfig()};

    return this.#baseline.value;
  }

  public abstract getDefaultValue(): ValueType;

  public readConfig(): ValueType {
    return _.get(this.entity.dto, this.readPath, this.getDefaultValue());
  }

  public getValueChangingQuery(model: Partial<ValueType>): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, this.writePath, model);
  }

  public isAvailable(): boolean {
    return this.options.requires?.every((requirement) => requirement.isFulfilled(this.entity.ctx, this)) ?? true;
  }

  protected makeQueries(model: Partial<ValueType>): RciQuery[] {
    return this.isAvailable() ? this.getValueChangingQuery(model) : [];
  }

  public writeConfig(model: Partial<ValueType>): RciQuery[] {
    if (this.areValuesEqual(this.configValue, model)) {
      return [];
    }

    return this.makeQueries(model);
  }

  protected areValuesEqual(value1: Partial<ValueType>, value2: Partial<ValueType>): boolean {
    return _.isEqual(value1, value2);
  }
}
