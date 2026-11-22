import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {BaseTrait} from '../../traits';
import {BaseField, type FieldOptions} from '../_base.field';
import type {RciListType} from './list.types';
import {NO_COMMAND} from '../../rci';

export class ObjectListField<T, S = string> extends BaseField<RciListType<T>> {
  #items: T[] | undefined;

  protected override get configValue(): T[] {
    return this.#items ??= this.readConfig();
  }

  constructor(
    public override entity: BaseTrait,
    public fromScalar: (o: S) => T,
    public toScalar: (o: T) => S,
    public override writePath: string,
    public override options: FieldOptions<RciListType<T>> = {},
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

    this.#items = [];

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

    const currentLength = this.configValue.length;

    this.#items = _.filter(this.configValue, (_item) => !_.isEqual(_item, item));

    if (this.configValue.length === currentLength) {
      return [];
    }

    return this.makeQueries([{...item, ...NO_COMMAND}]);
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
}
