import * as _ from 'lodash-es';
import type {EntityCore} from '../../entity-core';
import {toNumber} from '../../reads/reply.utils';
import {BaseField, type FieldOptions} from '../_base.field';

export class NumberField extends BaseField<number> {
  constructor(
    entity: EntityCore,
    writePath: string,
    options: FieldOptions<number> = {},
  ) {
    super(entity, writePath, options);
  }

  public getDefaultValue(): number {
    return this.options?.defaultValue ?? 0;
  }

  public override readConfig(): number {
    return toNumber(_.get(this.entity.dto, this.readPath)) ?? this.getDefaultValue();
  }
}
