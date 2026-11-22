import {BaseField} from '../fields/_base.field';
import {ObjectListField} from '../fields/list/object.list.field';
import type {EntityProbe} from './harness';

export const FIELD_PATHS: Record<string, string> = {
  address: 'ip.address',
  gateway: 'ip.gateway',
  acceptRemoteDnsV4: 'ip.acceptRemoteDns',
  mtu: 'ip.mtu',
  dnsV4: 'ip.dns',
  global: 'isp.global',
  upstream: 'igmp.upstream',
  downstream: 'igmp.downstream',
  ipv6Address: 'ipv6.address',
  ipv6Prefix: 'ipv6.prefix',
  ipv6Gateway: 'ipv6.gateway',
  dnsV6: 'ipv6.dns',
  acceptRemoteDnsV6: 'ipv6.acceptRemoteDns',
  ssid: 'wifi.ssid',
  psk: 'wifi.psk',
  wps: 'wifi.wps',
  apn: 'mobile.apn',
  acq: 'mobile.acq',
};

function getField(entity: unknown, property: string): BaseField<unknown> {
  const field = (entity as Record<string, unknown>)[property];

  if (!(field instanceof BaseField)) {
    throw new Error(`Expected field "${property}" on probe entity`);
  }

  return field;
}

function getListField(entity: unknown, property: string): ObjectListField<unknown> {
  const field = getField(entity, property);

  if (!(field instanceof ObjectListField)) {
    throw new Error(`Expected list field "${property}" on probe entity`);
  }

  return field as unknown as ObjectListField<unknown, string>;
}

export function fieldProbes(entity: object): Record<string, EntityProbe> {
  const probes: Record<string, EntityProbe> = {};

  for (const [property, value] of Object.entries(entity)) {
    if (!(value instanceof BaseField)) {
      continue;
    }

    const fieldName = FIELD_PATHS[property] ?? property;
    const readConfig = (current: unknown) => getField(current, property).readConfig();
    const writeSame = (current: unknown) => {
      const field = getField(current, property);

      return field.writeConfig(field.readConfig() as Partial<unknown>);
    };
    const writeDefault = (current: unknown) => {
      const field = getField(current, property);

      return field.writeConfig(field.getDefaultValue() as Partial<unknown>);
    };

    probes[`${fieldName}.readConfig`] = readConfig;
    probes[`${fieldName}.writeConfig(same)`] = writeSame;
    probes[`${fieldName}.writeConfig(default)`] = writeDefault;

    if (!(value instanceof ObjectListField)) {
      continue;
    }

    probes[`${fieldName}.getScalarList`] = (current) => {
      return getListField(current, property).getScalarList();
    };
    probes[`${fieldName}.deleteAll`] = (current) => {
      return getListField(current, property).deleteAll();
    };
    probes[`${fieldName}.deleteOne(first)+getScalarList`] = (current) => {
      const field = getListField(current, property);
      const config = field.readConfig();
      const first = Array.isArray(config) ? config[0] : undefined;
      const queries = first === undefined ? [] : field.deleteOne(first);

      return {queries, rest: field.getScalarList()};
    };
    probes[`${fieldName}.deleteOne(first)>writeConfig(original)`] = (current) => {
      const field = getListField(current, property);
      const original = field.readConfig();
      const first = Array.isArray(original) ? original[0] : undefined;
      const deletion = first === undefined ? [] : field.deleteOne(first);

      return [deletion, field.writeConfig(original)];
    };
    probes[`${fieldName}.deleteAll>writeConfig(original)`] = (current) => {
      const field = getListField(current, property);
      const original = field.readConfig();

      return [field.deleteAll(), field.writeConfig(original)];
    };
    probes[`${fieldName}.deleteAll>writeConfig(default)`] = (current) => {
      const field = getListField(current, property);

      return [field.deleteAll(), field.writeConfig(field.getDefaultValue())];
    };
  }

  return probes;
}
