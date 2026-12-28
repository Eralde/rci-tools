import * as _ from 'lodash-es';

export interface ListDifference<Value> {
  leaving: Value[];
  coming: Value[];
}

export const listDifference = <Value>(current: Value[], target: Value[]): ListDifference<Value> => ({
  leaving: _.difference(current, target),
  coming: _.difference(_.uniq(target), current),
});
