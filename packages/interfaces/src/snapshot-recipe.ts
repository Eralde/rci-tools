import type {RciQuery} from '@rci-tools/core';
import {type DeviceProfile, type ModelLogger, createModelContext} from './context';
import type {DeviceResponses} from './entity-model';

const NO_OP_LOGGER: ModelLogger = {
  info: () => undefined,
  warning: () => undefined,
  error: () => undefined,
};

export type SnapshotQueryKey = 'show' | 'sc' | 'ipoe' | 'ipvc';
export type SnapshotQueryGroup = 'live' | 'config';

export type SnapshotQuery =
  | (RciQuery<'show.interface'> & {
    readonly data: {readonly details: 'yes'};
    readonly key: 'show';
    readonly group: 'live';
  })
  | (RciQuery<'show.sc.interface'> & {readonly key: 'sc'; readonly group: 'config'})
  | (RciQuery<'show.sc.interface.ipoe'> & {readonly key: 'ipoe'; readonly group: 'config'})
  | (RciQuery<'show.sc.interface.ipvc'> & {readonly key: 'ipvc'; readonly group: 'config'});

export type SnapshotResults = Readonly<Partial<Record<SnapshotQueryKey, Record<string, unknown>>>>;

/** Queries for the `live` status and saved interface configuration groups on this device. */
export const snapshotQueries = (runtime: DeviceProfile): SnapshotQuery[] => {
  const context = createModelContext(() => runtime, NO_OP_LOGGER);
  const queries: SnapshotQuery[] = [
    {key: 'show', group: 'live', path: 'show.interface', data: {details: 'yes'}},
    {key: 'sc', group: 'config', path: 'show.sc.interface'},
    {key: 'ipoe', group: 'config', path: 'show.sc.interface.ipoe'},
  ];

  if (context.isDslDevice()) {
    queries.push({key: 'ipvc', group: 'config', path: 'show.sc.interface.ipvc'});
  }

  return queries;
};

const requireResult = (
  results: SnapshotResults,
  key: 'show' | 'sc' | 'ipoe',
): Record<string, unknown> => {
  const result = results[key];

  if (result === undefined) {
    throw new Error(`fromResults: missing required reply "${key}"`);
  }

  return result;
};

/** Converts query replies keyed by the recipe keys into model input. */
export const fromResults = (results: SnapshotResults): DeviceResponses => {
  const responses: DeviceResponses = {
    show: requireResult(results, 'show'),
    sc: requireResult(results, 'sc'),
    ipoe: requireResult(results, 'ipoe'),
  };
  const ipvc = results.ipvc;

  if (ipvc !== undefined) {
    responses.ipvc = ipvc;
  }

  return responses;
};
