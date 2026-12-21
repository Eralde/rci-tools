import {describe, expect, it} from 'vitest';
import type {EntityCore} from '../../entity-core';
import {IpvcRolesField} from './ipvc-roles.field';

const createField = (role: unknown): IpvcRolesField => {
  const entity = {
    dto: {sc: {ipvc: {role}}, show: {}},
  } as unknown as EntityCore;

  return new IpvcRolesField(entity);
};

describe('IpvcRolesField.readConfig', () => {
  it.each([
    ['empty input', '', []],
    ['undefined input', undefined, []],
    ['duplicate roles', 'inet,iptv,inet', ['inet', 'iptv', 'inet']],
    ['SFP value', 'SFP', ['SFP']],
    ['trailing separator', 'inet,', ['inet']],
    ['non-string input', 42, ['42']],
  ])('handles %s', (_name, value, expected) => {
    expect(createField(value).readConfig()).toEqual(expected);
  });
});
