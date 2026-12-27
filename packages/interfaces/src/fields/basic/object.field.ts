import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {type FieldOptions} from '../_base.field';
import {CompositeField} from '../_composite.field';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import * as _ from 'lodash-es';
import {type GenericObject, NO_COMMAND} from '../../rci';

export class ObjectField extends CompositeField<GenericObject> {
  protected override readonly requiredMembers = [] as const;

  constructor(
    protected override entity: EntityCore,
    public override writePath: string,
    public override options: FieldOptions<GenericObject> = {},
  ) {
    super(entity, writePath, options);
  }

  protected override getValueChangingQuery(value: GenericObject): RciQuery[] {
    const data = _.isEmpty(value)
      ? NO_COMMAND
      : value;

    return makeConfigurationQueries(this.entity.name, this.writePath, data);
  }

  public getDefaultValue(): GenericObject {
    return this.options?.defaultValue ?? {};
  }

  protected override getMemberKeys(): readonly string[] | null {
    return null;
  }
}
