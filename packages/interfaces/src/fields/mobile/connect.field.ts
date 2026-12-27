import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {BooleanField} from '../basic';
import type {FieldOptions} from '../_base.field';
import type {EntityCore} from '../../entity-core';
import {makeConfigurationQueries} from '../../helpers';

export class ConnectField extends BooleanField {
  constructor(
    entity: EntityCore,
    options: Pick<FieldOptions<boolean>, 'requires'> = {},
  ) {
    super(
      entity,
      'connect',
      {
        defaultValue: false,
        readPath: 'sc.connect.no',
        ...options,
      },
    );
  }

  public override getDefaultValue(): boolean {
    return this.options?.defaultValue ?? false;
  }

  public override readConfig(): boolean {
    return !_.get(this.entity.dto, this.readPath);
  }

  public override writeConfig(model: boolean): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    return makeConfigurationQueries(
      this.entity.name,
      this.writePath,
      {
        no: !model,
      },
    );
  }
}
