import {Capability} from '../capability';
import {BaseField} from '../fields/_base.field';
import {ObjectListField} from '../fields/list/object.list.field';
import type {EntityProbe} from './harness';

function getField(entity: unknown, property: string, owner?: string): BaseField<unknown> {
  const target = owner ? (entity as Record<string, unknown>)[owner] : entity;
  const field = (target as Record<string, unknown>)[property];

  if (!(field instanceof BaseField)) {
    throw new Error(`Expected field "${owner ? `${owner}.` : ''}${property}" on probe entity`);
  }

  return field as BaseField<unknown>;
}

function getListField(entity: unknown, property: string, owner?: string): ObjectListField<unknown> {
  const field = getField(entity, property, owner);

  if (!(field instanceof ObjectListField)) {
    throw new Error(`Expected list field "${owner ? `${owner}.` : ''}${property}" on probe entity`);
  }

  return field as unknown as ObjectListField<unknown, string>;
}

function addFieldProbes(
  probes: Record<string, EntityProbe>,
  property: string,
  value: BaseField<any, any>,
  owner?: string,
): void {
  const fieldName = owner ? `${owner}.${property}` : property;
  const readConfig = (current: unknown) => getField(current, property, owner).readConfig();
  const writeSame = (current: unknown) => {
    const field = getField(current, property, owner);

    return field.writeConfig(field.readConfig() as Partial<unknown>);
  };
  const writeDefault = (current: unknown) => {
    const field = getField(current, property, owner);

    return field.writeConfig(field.getDefaultValue() as Partial<unknown>);
  };

  probes[`${fieldName}.readConfig`] = readConfig;
  probes[`${fieldName}.writeConfig(same)`] = writeSame;
  probes[`${fieldName}.writeConfig(default)`] = writeDefault;

  if (!(value instanceof ObjectListField)) {
    return;
  }

  probes[`${fieldName}.getScalarList`] = (current) => getListField(current, property, owner).getScalarList();
  probes[`${fieldName}.deleteAll`] = (current) => getListField(current, property, owner).deleteAll();
  probes[`${fieldName}.deleteOne(first)+getScalarList`] = (current) => {
    const field = getListField(current, property, owner);
    const config = field.readConfig();
    const first = Array.isArray(config) ? config[0] : undefined;
    const queries = first === undefined ? [] : field.deleteOne(first);

    return {queries, rest: field.getScalarList()};
  };
  probes[`${fieldName}.deleteOne(first)>writeConfig(original)`] = (current) => {
    const field = getListField(current, property, owner);
    const original = field.readConfig();
    const first = Array.isArray(original) ? original[0] : undefined;
    const deletion = first === undefined ? [] : field.deleteOne(first);

    return [deletion, field.writeConfig(original)];
  };
  probes[`${fieldName}.deleteAll>writeConfig(original)`] = (current) => {
    const field = getListField(current, property, owner);
    const original = field.readConfig();

    return [field.deleteAll(), field.writeConfig(original)];
  };
  probes[`${fieldName}.deleteAll>writeConfig(default)`] = (current) => {
    const field = getListField(current, property, owner);

    return [field.deleteAll(), field.writeConfig(field.getDefaultValue())];
  };
}

export function fieldProbes(entity: object): Record<string, EntityProbe> {
  const probes: Record<string, EntityProbe> = {};

  for (const [property, value] of Object.entries(entity)) {
    if (value instanceof BaseField) {
      addFieldProbes(probes, property, value);
      continue;
    }

    if (!(value instanceof Capability)) {
      continue;
    }

    for (const [fieldProperty, field] of Object.entries(value)) {
      if (field instanceof BaseField) {
        addFieldProbes(probes, fieldProperty, field, property);
      }
    }
  }

  return probes;
}
