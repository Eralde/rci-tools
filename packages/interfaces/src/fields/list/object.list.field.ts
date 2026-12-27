import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {BaseField, type FieldOptions} from '../_base.field';
import type {RciListType} from './list.types';
import {NO_COMMAND} from '../../rci';

export class ObjectListField<T, S = string> extends BaseField<RciListType<T>> {
  #items: T[] | undefined;

  protected override get configValue(): T[] {
    return this.#items ??= this.readConfig();
  }

  constructor(
    entity: EntityCore,
    public readonly fromScalar: (o: S) => T,
    public readonly toScalar: (o: T) => S,
    writePath: string,
    options: FieldOptions<RciListType<T>> = {},
  ) {
    super(entity, writePath, options);
  }

  public getDefaultValue(): RciListType<T> {
    return [];
  }

  public deleteAll(): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (_.isEmpty(this.configValue)) {
      return [];
    }

    return this.makeQueries(NO_COMMAND);
  }

  public getScalarList(): S[] {
    return _.map(this.configValue, (item) => this.toScalar(item));
  }

  public setScalarList(list: S[]): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (this.isListEqual(list)) {
      return [];
    }

    const _list = [
      NO_COMMAND,
      ...list.map((item) => this.fromScalar(item)),
    ] as RciListType<T>;

    return this.makeQueries(_list);
  }

  public deleteOne(item: T): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    const currentItems = this.configValue;
    const remainingItems = _.filter(currentItems, (_item) => !_.isEqual(_item, item));

    if (remainingItems.length === currentItems.length) {
      return [];
    }

    return this.makeItemQueries([{...item, ...NO_COMMAND}]);
  }

  public addOne(item: T): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (_.some(this.configValue, (_item) => _.isEqual(_item, item))) {
      return [];
    }

    return this.makeItemQueries([item]);
  }

  public override readConfig(): T[] {
    const list = _.get(this.entity.dto, this.readPath, []) as S[];

    return _.map(
      list,
      (item) => {
        return _.isObject(item)
          ? item as T
          : this.fromScalar(item);
      },
    );
  }

  protected isListEqual(value: S[]): boolean {
    const sortedCurrent = _.cloneDeep(this.getScalarList()).sort();
    const sortedNew = _.cloneDeep(value).sort();

    return _.isEqual(sortedCurrent, sortedNew);
  }

  protected makeItemQueries(items: T[]): RciQuery[] {
    return this.makeQueries(items as RciListType<T>);
  }
}
