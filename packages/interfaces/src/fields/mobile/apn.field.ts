import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import type {EntityCore} from '../../entity-core';
import {BaseField} from '../_base.field';
import {NO_COMMAND} from '../../rci';

// 'interface {name} mobile apn comment' is coupled with
// the 'interface {name} mobile apn' and can't be configured separately
export interface ApnModel {
  apn: string;
  comment?: string;
}

export class ApnField extends BaseField<ApnModel> {
  constructor(
    public override entity: EntityCore,
  ) {
    super(entity, 'mobile.apn');
  }

  public getDefaultValue(): ApnModel {
    return {
      apn: '',
      comment: '',
    };
  }

  public override readConfig(): ApnModel {
    const apnData = _.get(this.entity.dto, this.readPath, {}) as
      {apn?: string; comment?: string} | null | undefined;

    return {
      apn: apnData?.apn ?? '',
      comment: apnData?.comment ?? '',
    };
  }

  public override getValueChangingQuery(model: ApnModel): RciQuery[] {
    const data = model.apn
      ? {
        apn: model.apn,
        comment: model.comment || '',
      }
      : NO_COMMAND;

    return makeConfigurationQueries(this.entity.name, this.writePath, data);
  }
}
