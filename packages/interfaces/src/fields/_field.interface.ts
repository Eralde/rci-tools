import type {RciQuery} from '@rci-tools/core';

export interface ReadableField<ValueType> {
  readConfig(): ValueType;

  getDefaultValue(): ValueType;
}

export interface WritableField<ValueType> extends ReadableField<ValueType> {
  getValueChangingQuery(model: Partial<ValueType>): RciQuery[];

  writeConfig(model: Partial<ValueType>): RciQuery[];
}
