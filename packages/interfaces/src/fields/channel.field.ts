import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {StringField} from './basic';
import {makeConfigurationQueries} from '../helpers';
import {WIFI_DEFAULT_CHANNEL} from '../rci';

export class ChannelField extends StringField {
  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, 'channel.channel');
  }

  public override getDefaultValue(): string {
    return WIFI_DEFAULT_CHANNEL; // special value
  }

  protected override getValueChangingQuery(data: string): RciQuery[] {
    if (data === WIFI_DEFAULT_CHANNEL || !data) {
      return makeConfigurationQueries(this.entity.name, this.writePath, false);
    }

    return super.getValueChangingQuery(data);
  }
}
