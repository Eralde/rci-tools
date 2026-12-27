import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {BaseField, type FieldOptions} from '../_base.field';
import type {EntityCore} from '../../entity-core';
import {NO_COMMAND} from '../../rci';

/**
 * Standard string device configuration field implementation.
 * It can be used for 'description', 'comment', etc.
 */
export class StringField extends BaseField<string> {
  constructor(
    protected override entity: EntityCore,
    public override writePath: string,
    public override readonly options: FieldOptions<string> = {defaultValue: ''},
  ) {
    super(entity, writePath, options);
  }

  public getDefaultValue(): string {
    return this.options?.defaultValue ?? '';
  }

  public override readConfig(): string {
    const config = _.get(this.entity.dto, this.readPath, this.getDefaultValue());

    return String(config ?? this.getDefaultValue());
  }

  protected override getValueChangingQuery(data: string): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, this.writePath, data || NO_COMMAND);
  }
}
