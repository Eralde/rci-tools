import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {type FieldOptions} from '../_base.field';
import {CompositeField} from '../_composite.field';
import {IP_GLOBAL} from './ip.constants';
import {NO_COMMAND} from '../../rci';

export const NO_IP_GLOBAL_ORDER_VALUE = -1;

export interface IpGlobalModel {
  isEnabled: boolean;
  order: number;
}

export class IpGlobalField extends CompositeField<IpGlobalModel> {
  protected override readonly requiredMembers = ['isEnabled', 'order'] as const;

  constructor(
    entity: EntityCore,
    options: FieldOptions<IpGlobalModel> = {},
  ) {
    super(entity, IP_GLOBAL, options);
  }

  public override readConfig(): IpGlobalModel {
    const configuration = this.entity.dto.sc;
    const ipConfiguration = configuration['ip'] as {
      global?: {order?: number | null} | null;
    } | null | undefined;
    const ipGlobalData: {order?: number | null} = ipConfiguration?.global ?? {};

    const isEnabled = _.has(ipGlobalData, 'order');

    return {
      isEnabled,
      order: ipGlobalData.order ?? NO_IP_GLOBAL_ORDER_VALUE,
    };
  }

  public getDefaultValue(): IpGlobalModel {
    return {
      isEnabled: false,
      order: NO_IP_GLOBAL_ORDER_VALUE,
    };
  }

  protected override getValueChangingQuery(model: IpGlobalModel): RciQuery[] {
    let data;

    if (!model.isEnabled) {
      data = NO_COMMAND;
    } else if (model.order !== NO_IP_GLOBAL_ORDER_VALUE) {
      data = {enabled: true, order: model.order};
    } else {
      data = {auto: true}; // enable & set order to the highest value (highest order === lowest priority)
    }

    return makeConfigurationQueries(
      this.entity.name,
      IP_GLOBAL,
      data,
    );
  }

  protected override areValuesEqual(value1: IpGlobalModel, value2: IpGlobalModel): boolean {
    if (value1?.isEnabled !== value2?.isEnabled) {
      return false;
    }

    // Order has no effect while ip global is off; patchConfig({order}) then returns [] without a warning.
    if (!value1?.isEnabled) {
      return true;
    }

    return value1?.order === value2?.order;
  }
}
