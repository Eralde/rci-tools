import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {IncludeItem} from '../../capabilities/include';
import type {EntityCore} from '../../entity-core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {NO_COMMAND} from '../../rci';
import type {FieldOptions} from '../_base.field';
import {ObjectListField} from './object.list.field';
import type {RciListType} from './list.types';

const toItem = (name: string): IncludeItem => ({interface: name});
const toName = (item: IncludeItem): string => item.interface;

/**
 * The device takes one member per `include` command, so every member is sent as its own query.
 */
export class IncludeListField extends ObjectListField<IncludeItem> {
  constructor(entity: EntityCore, options: FieldOptions<RciListType<IncludeItem>> = {}) {
    super(entity, toItem, toName, 'include', options);
  }

  public override setScalarList(names: string[]): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    const current = this.getScalarList();
    const leaving = _.difference(current, names);
    const coming = _.difference(_.uniq(names), current);

    return this.makeItemQueries([
      ...leaving.map((name) => ({...toItem(name), ...NO_COMMAND})),
      ...coming.map(toItem),
    ]);
  }

  protected override makeItemQueries(items: IncludeItem[]): RciQuery[] {
    return items.flatMap((item) => makeConfigurationQueries(this.entity.name, this.writePath, item));
  }
}
