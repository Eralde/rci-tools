import {describe, expect, it} from 'vitest';
import {StringHelper} from './string.helper';

describe('StringHelper.stringToPortsArray', () => {
  it.each([
    ['empty input', '', []],
    ['undefined input', undefined, []],
    ['duplicate ports', 'Port1,Port2,Port1', ['Port1', 'Port2']],
    ['SFP port', 'SFP', ['SFP']],
    ['trailing separator', 'Port1,', ['Port1']],
    ['non-string input', 42, ['42']],
  ])('handles %s', (_name, value, expected) => {
    expect(StringHelper.stringToPortsArray(value)).toEqual(expected);
  });
});
