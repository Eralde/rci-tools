import type {ModelTranslator} from '../rci';
import {InterfaceEntity} from '../entity/interface.entity';

export const STUB_TRANSLATOR: ModelTranslator = {
  instant: (key, params) => `t(${key}${params ? ` ${JSON.stringify(params)}` : ''})`,
};

export function serialize(value: unknown): unknown {
  if (typeof value === 'undefined') {
    return {$undefined: true};
  }

  if (value instanceof InterfaceEntity) {
    return {$entity: value.name};
  }

  if (typeof value === 'function') {
    try {
      return {$fn: (value as (language: string, translator: ModelTranslator) => unknown)('en', STUB_TRANSLATOR)};
    } catch (error) {
      return {$fn: {$throws: error instanceof Error ? error.message : String(error)}};
    }
  }

  if (Array.isArray(value)) {
    return value.map(serialize);
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value).sort()
      .map((key) => [key, serialize((value as Record<string, unknown>)[key])]);

    return Object.fromEntries(entries);
  }

  return value;
}
