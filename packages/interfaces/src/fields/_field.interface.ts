import type {RciQuery} from '@rci-tools/core';

export interface ReadableField<ValueType> {
  readConfig(): ValueType;

  getDefaultValue(): ValueType;
}

export interface WritableField<ValueType> extends ReadableField<ValueType> {
  writeConfig(model: ValueType): RciQuery[];
}
