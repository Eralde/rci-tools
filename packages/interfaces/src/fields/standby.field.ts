import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {NO_COMMAND} from '../rci';
import {BaseField} from './_base.field';
import {custom} from './requirements';

export interface StandbyConfiguration {
  isEnabled: boolean;
  timeout: number | string; // seconds; '' — not set
}

export class StandbyField extends BaseField<StandbyConfiguration> {
  constructor(entity: EntityCore) {
    super(entity, 'standby', {requires: [custom(() => entity.ctx.isInRouterMode())]});
  }

  public override readConfig(): StandbyConfiguration {
    const configuration = _.get(this.entity.dto, this.readPath) as {
      enable?: boolean;
      timeout?: {seconds?: number | string | null} | null;
    } | null | undefined;

    if (!configuration) {
      return this.getDefaultValue();
    }

    return {
      isEnabled: configuration.enable as boolean,
      timeout: configuration.timeout?.seconds as number | string,
    };
  }

  public getDefaultValue(): StandbyConfiguration {
    return {isEnabled: false, timeout: ''};
  }

  public override getValueChangingQuery(model: Partial<StandbyConfiguration>): RciQuery[] {
    return makeConfigurationQueries(
      this.entity.name,
      'standby',
      {
        enable: model.isEnabled ?? false,
        timeout: model.timeout ? {seconds: model.timeout} : NO_COMMAND,
      },
    );
  }
}
