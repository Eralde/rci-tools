import type {EntityCore} from '../../entity-core';
import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {CompositeField} from '../_composite.field';
import {type GenericObject, NO_COMMAND} from '../../rci';

const WRITE_PATH = 'dsl.isp-profile';

export interface DslIspProfileModel {
  country: string;
  profile: string;
}

export class DslIspProfileField extends CompositeField<DslIspProfileModel> {
  protected override readonly requiredMembers = ['country', 'profile'] as const;

  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, WRITE_PATH);
  }

  public getDefaultValue(): DslIspProfileModel {
    return {
      country: '',
      profile: '',
    };
  }

  public override readConfig(): DslIspProfileModel {
    const configuration = this.entity.dto.sc;
    const fieldData = _.get(configuration, this.writePath) as DslIspProfileModel;

    if (!fieldData) {
      return this.getDefaultValue();
    }

    return {
      country: fieldData?.country ?? '',
      profile: fieldData?.profile ?? '',
    };
  }

  protected override getValueChangingQuery(model: DslIspProfileModel): RciQuery[] {
    const writeData = this.getWriteData(model);

    return makeConfigurationQueries(this.entity.name, this.writePath, writeData);
  }

  protected getWriteData(model: DslIspProfileModel): GenericObject {
    return model?.profile && model?.country
      ? model
      : NO_COMMAND;
  }

  protected override areValuesEqual(value1: DslIspProfileModel, value2: DslIspProfileModel): boolean {
    return _.isEqual(this.getWriteData(value1), this.getWriteData(value2));
  }
}
