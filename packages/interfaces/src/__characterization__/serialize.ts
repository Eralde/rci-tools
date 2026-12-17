import {InterfaceEntity} from '../entity/interface.entity';

interface CharacterizationTranslator {
  instant(key: string, params?: Record<string, unknown>): string;
}

export const STUB_TRANSLATOR: CharacterizationTranslator = {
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
      return {$fn: (value as (language: string, translator: CharacterizationTranslator) => unknown)(
        'en',
        STUB_TRANSLATOR,
      )};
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
