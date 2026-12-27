import * as _ from 'lodash-es';

export interface ScalarListDifference<Value> {
  leaving: Value[];
  coming: Value[];
}

export const scalarListDifference = <Value>(current: Value[], target: Value[]): ScalarListDifference<Value> => ({
  leaving: _.difference(current, target),
  coming: _.difference(_.uniq(target), current),
});
