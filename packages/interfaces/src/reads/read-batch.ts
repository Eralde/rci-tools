import type {RciQuery} from '@rci-tools/core';
import {hasDeviceError} from './reply.utils';
import type {InterfaceRead, InterfaceTarget} from './interface-read';

export type InterfaceReadResult<Value> =
  | {readonly value: Value; readonly problem: null}
  | {
    readonly value: null;
    readonly problem: 'no-reply' | 'device-error' | 'unrecognized';
    readonly reply: unknown;
  };

export interface InterfaceReadBatch<Value, Path extends string = string> {
  /** One query per unique name, in first-seen order. A new plain array. */
  readonly queries: RciQuery<Path>[];
  /** `replies[i]` answers `queries[i]`. Extra replies are ignored. */
  readonly parse: (replies: readonly unknown[]) => ReadonlyMap<string, InterfaceReadResult<Value>>;
}

/** Builds one query per unique interface name and maps each reply to its parsed value or problem. */
export const readBatch = <Target extends InterfaceTarget, Value, Path extends string>(
  read: InterfaceRead<Target, Value, Path>,
  targets: readonly Target[],
): InterfaceReadBatch<Value, Path> => {
  const targetsByName = new Map<string, Target>();

  targets.forEach((target) => {
    if (!targetsByName.has(target.name)) {
      targetsByName.set(target.name, target);
    }
  });

  const uniqueTargets = [...targetsByName.values()];

  return {
    queries: uniqueTargets.map((target) => read.query(target)),
    parse: (replies) => {
      const results = new Map<string, InterfaceReadResult<Value>>();

      uniqueTargets.forEach((target, index) => {
        const reply = replies[index];
        const value = read.parse(reply, target);

        if (value !== null) {
          results.set(target.name, {value, problem: null});

          return;
        }

        const problem = reply === undefined ? 'no-reply' : hasDeviceError(reply) ? 'device-error' : 'unrecognized';

        results.set(target.name, {value: null, problem, reply});
      });

      return results;
    },
  };
};
