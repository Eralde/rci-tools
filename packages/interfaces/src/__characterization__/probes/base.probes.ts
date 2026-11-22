import type {InterfaceEntityType} from '../../entity-model.types';
import type {EntityProbe} from '../harness';
import {fieldProbes} from '../paths';

function property(entity: unknown, name: string): unknown {
  if (entity === null || (typeof entity !== 'object' && typeof entity !== 'function')) {
    return undefined;
  }

  return (entity as Record<string, unknown>)[name];
}

function invoke(entity: unknown, name: string, ...args: unknown[]): unknown {
  const method = property(entity, name);

  if (typeof method !== 'function') {
    throw new Error(`Probe entity has no method "${name}"`);
  }

  return (method as (...methodArgs: unknown[]) => unknown).apply(entity, args);
}

function methodProbes(): Record<string, EntityProbe> {
  return {
    'name': (entity) => property(entity, 'name'),
    'type': (entity) => property(entity, 'type'),
    'rename': (entity) => property(entity, 'rename'),
    'getGroup': (entity) => invoke(entity, 'getGroup'),
    'getIndex': (entity) => invoke(entity, 'getIndex'),
    'getUptime': (entity) => invoke(entity, 'getUptime'),
    'isPublic': (entity) => invoke(entity, 'isPublic'),
    'getIp46Children': (entity) => invoke(entity, 'getIp46Children'),
    'getConnectedIp46Child': (entity) => invoke(entity, 'getConnectedIp46Child'),
    'getLabelData': (entity) => invoke(entity, 'getLabelData'),
    'getTypeInfo': (entity) => invoke(entity, 'getTypeInfo'),
    'getStatus': (entity) => invoke(entity, 'getStatus', false),
    'roles.getRoles': (entity) => invoke(entity, 'getRoles'),
    'roles.hasAnyRole': (entity) => invoke(entity, 'hasAnyRole'),
    'roles.hasRole(inet)': (entity) => invoke(entity, 'hasRole', 'inet'),
    'roles.hasRoleOwner': (entity) => invoke(entity, 'hasRoleOwner'),
    'roles.getRoleOwner': (entity) => invoke(entity, 'getRoleOwner'),
    'roles.getChangeRoleQuery([inet])': (entity) => invoke(entity, 'getChangeRoleQuery', ['inet']),
  };
}

function optionalMethodProbes(sample: object): Record<string, EntityProbe> {
  const probes: Record<string, EntityProbe> = {};
  const hasIsp = ['BridgeEntity', 'GigabitEthernetEntity', 'IpoeEntity', 'VlanEntity', 'XGigabitEthernetEntity']
    .includes(sample.constructor.name);

  if (typeof property(sample, 'getCurrentAddress') === 'function') {
    probes['ip.hasConflictWith'] = (entity) => invoke(entity, 'hasConflictWith');
    probes['ip.getSubnetString'] = (entity) => invoke(entity, 'getSubnetString');
    probes['ip.getSubnetSize'] = (entity) => invoke(entity, 'getSubnetSize');
    probes['ip.getCurrentAddress'] = (entity) => invoke(entity, 'getCurrentAddress');
    probes['ip.getCurrentMask'] = (entity) => invoke(entity, 'getCurrentMask');
  }

  if (typeof property(sample, 'getCurrentIpv6Addresses') === 'function') {
    probes['ipv6.getCurrentAddresses'] = (entity) => invoke(entity, 'getCurrentIpv6Addresses');
  }

  if (typeof property(sample, 'getIncludedEntities') === 'function') {
    probes['include.getIncludedEntities'] = (entity) => invoke(entity, 'getIncludedEntities');
    probes['include.getIncludeQueries(<first Port>)'] = (entity, ctx) => {
      const firstPort = ctx.collection.find((candidate) => candidate.type === 'Port');

      return invoke(entity, 'getIncludeQueries', firstPort?.name ?? '');
    };
    probes['include.getExcludeQueries(<first Port>)'] = (entity, ctx) => {
      const firstPort = ctx.collection.find((candidate) => candidate.type === 'Port');

      return invoke(entity, 'getExcludeQueries', firstPort?.name ?? '');
    };
  }

  if (hasIsp && typeof property(sample, 'getPriority') === 'function') {
    probes['isp.getPriority()'] = (entity) => invoke(entity, 'getPriority');
  }

  if (hasIsp && typeof property(sample, 'canBeGlobal') === 'function') {
    probes['isp.global.isAvailable'] = (entity) => invoke(entity, 'canBeGlobal');
    probes['isp.global.isEnabled'] = (entity) => invoke(entity, 'isGlobal');
  }

  if (hasIsp && typeof property(sample, 'isDefaultGateway') === 'function') {
    probes['isp.isDefaultGateway'] = (entity) => invoke(entity, 'isDefaultGateway');
  }

  if (typeof property(sample, 'makeDeletionQueries') === 'function') {
    probes['lifecycle.makeDeletionQueries'] = (entity) => invoke(entity, 'makeDeletionQueries');
  }

  if (typeof property(property(sample, 'iseg'), 'getCurrentVlanId') === 'function') {
    probes['iseg.getCurrentVlanId'] = (entity) => invoke(property(entity, 'iseg'), 'getCurrentVlanId');
    probes['iseg.getAccessPorts'] = (entity) => invoke(property(entity, 'iseg'), 'getAccessPorts');
  }

  return probes;
}

// Each method is invoked by name so snapshots preserve failures from the current class surface.
export function baseEntityProbes(sample: InterfaceEntityType): Record<string, EntityProbe> {
  return {
    ...methodProbes(),
    ...fieldProbes(sample),
    ...optionalMethodProbes(sample),
  };
}
