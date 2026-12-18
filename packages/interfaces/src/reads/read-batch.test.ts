import {expect, it} from 'vitest';
import {readBatch} from './read-batch';
import type {InterfaceRead, InterfaceTarget} from './interface-read';

type TaggedTarget = InterfaceTarget & {readonly label: string};

const taggedRead: InterfaceRead<TaggedTarget, string, 'show.test'> = {
  kind: 'measurement',
  query: (target) => ({path: 'show.test', data: {name: target.name}}),
  parse: (reply, target) => (reply === true ? target.label : null),
};

const nullableRead: InterfaceRead<InterfaceTarget, string, 'show.test'> = {
  kind: 'measurement',
  query: (target) => ({path: 'show.test', data: {name: target.name}}),
  parse: () => null,
};

it('builds queries and results in target order, merging duplicate names with the first target', () => {
  const batch = readBatch(
    taggedRead,
    [
      {name: 'alpha', label: 'first alpha'},
      {name: 'beta', label: 'beta'},
      {name: 'alpha', label: 'later alpha'},
    ],
  );

  expect(batch.queries).toEqual([
    {path: 'show.test', data: {name: 'alpha'}},
    {path: 'show.test', data: {name: 'beta'}},
  ]);

  const results = batch.parse([true, true]);

  expect([...results.keys()]).toEqual(['alpha', 'beta']);
  expect(results).toEqual(new Map([
    ['alpha', {value: 'first alpha', problem: null}],
    ['beta', {value: 'beta', problem: null}],
  ]));
});

it('reports no-reply, device-error, and unrecognized replies without hiding targets', () => {
  const batch = readBatch(
    nullableRead,
    [
      {name: 'short'},
      {name: 'device-error'},
      {name: 'unrecognized'},
    ],
  );
  const deviceError = {status: [{status: 'error', message: 'No such interface'}]};
  const unrecognized = {status: 'error'};

  expect(batch.parse([undefined, deviceError, unrecognized])).toEqual(new Map([
    ['short', {value: null, problem: 'no-reply', reply: undefined}],
    ['device-error', {value: null, problem: 'device-error', reply: deviceError}],
    ['unrecognized', {value: null, problem: 'unrecognized', reply: unrecognized}],
  ]));
});

it('keeps parsed values when reply also contains a device error', () => {
  const deviceError = {status: [{status: 'error'}]};
  const read: InterfaceRead<InterfaceTarget, string, 'show.test'> = {
    ...nullableRead,
    parse: (reply) => (reply === deviceError ? 'parsed value' : null),
  };
  const batch = readBatch(read, [{name: 'alpha'}]);

  expect(batch.parse([deviceError])).toEqual(new Map([
    ['alpha', {value: 'parsed value', problem: null}],
  ]));
});

it('uses short reply arrays as no-reply and ignores extra replies', () => {
  const batch = readBatch(nullableRead, [{name: 'alpha'}, {name: 'beta'}]);
  const results = batch.parse([{status: 'unrecognized'}, {status: 'unrecognized'}, {status: 'ignored'}]);

  expect(results.size).toBe(2);
  expect(results.get('alpha')).toEqual({value: null, problem: 'unrecognized', reply: {status: 'unrecognized'}});
  expect(results.get('beta')).toEqual({value: null, problem: 'unrecognized', reply: {status: 'unrecognized'}});
  expect(batch.parse([{status: 'unrecognized'}]).get('beta')).toEqual({
    value: null,
    problem: 'no-reply',
    reply: undefined,
  });
});
