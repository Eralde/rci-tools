import type {InterfaceEntityType} from '../../entity-model.types';
import type {EntityProbe} from '../harness';
import {Deletable} from '../../capabilities/lifecycle';
import {Include} from '../../capabilities/include';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {has} from '../../capability';
import type {InterfaceEntity} from '../../entity/interface.entity';
import {BaseField} from '../../fields/_base.field';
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
    'isDraft': (entity) => property(entity, 'isDraft'),
    'getGroup': (entity) => invoke(entity, 'getGroup'),
    'getIndex': (entity) => invoke(entity, 'getIndex'),
    'getUptime': (entity) => invoke(entity, 'getUptime'),
    'isPublic': (entity) => invoke(entity, 'isPublic'),
    'getIp46Children': (entity) => invoke(entity, 'getIp46Children'),
    'getConnectedIp46Child': (entity) => invoke(entity, 'getConnectedIp46Child'),
    'getLabelData': (entity) => invoke(entity, 'getLabelData'),
    'getTypeInfo': (entity) => invoke(entity, 'getTypeInfo'),
    'getStatus': (entity) => invoke(entity, 'getStatus', false),
    'roles.getRoles': (entity) => invoke(property(entity, 'roles'), 'getRoles'),
    'roles.hasAnyRole': (entity) => invoke(property(entity, 'roles'), 'hasAnyRole'),
    'roles.hasRole(inet)': (entity) => invoke(property(entity, 'roles'), 'hasRole', 'inet'),
    'roles.hasRoleOwner': (entity) => invoke(property(entity, 'roles'), 'hasRoleOwner'),
    'roles.getRoleOwner': (entity) => invoke(property(entity, 'roles'), 'getRoleOwner'),
    'roles.getChangeRoleQuery([inet])': (entity) => invoke(property(entity, 'roles'), 'getChangeRoleQuery', ['inet']),
  };
}

function optionalMethodProbes(sample: InterfaceEntity): Record<string, EntityProbe> {
  const probes: Record<string, EntityProbe> = {};

  if (has(sample, Ipv4)) {
    probes['ip.hasConflictWith'] = (entity) => invoke(property(entity, 'ip'), 'hasConflictWith');
    probes['ip.getSubnetString'] = (entity) => invoke(property(entity, 'ip'), 'getSubnetString');
    probes['ip.getSubnetSize'] = (entity) => invoke(property(entity, 'ip'), 'getSubnetSize');
    probes['ip.getCurrentAddress'] = (entity) => invoke(property(entity, 'ip'), 'getCurrentAddress');
    probes['ip.getCurrentMask'] = (entity) => invoke(property(entity, 'ip'), 'getCurrentMask');
  }

  if (has(sample, Ipv6)) {
    probes['ipv6.getCurrentAddresses'] = (entity) => invoke(property(entity, 'ipv6'), 'getCurrentAddresses');
  }

  if (has(sample, Include)) {
    probes['include.getIncludedEntities'] = (entity) => invoke(property(entity, 'include'), 'getIncludedEntities');
    probes['include.getIncludeQueries(<first Port>)'] = (entity, ctx) => {
      const firstPort = ctx.collection.entities.find((candidate) => candidate.type === 'Port');

      return invoke(property(entity, 'include'), 'getIncludeQueries', firstPort?.name ?? '');
    };
    probes['include.getExcludeQueries(<first Port>)'] = (entity, ctx) => {
      const firstPort = ctx.collection.entities.find((candidate) => candidate.type === 'Port');

      return invoke(property(entity, 'include'), 'getExcludeQueries', firstPort?.name ?? '');
    };
  }

  if (has(sample, Isp)) {
    probes['isp.getPriority()'] = (entity) => invoke(property(entity, 'isp'), 'getPriority');
    probes['isp.global.isAvailable'] = (entity) => invoke(property(property(entity, 'isp'), 'global'), 'isAvailable');
    probes['isp.standby.isAvailable'] = (entity) => invoke(property(property(entity, 'isp'), 'standby'), 'isAvailable');
    probes['isp.global.isEnabled'] = (entity) => property(property(property(entity, 'isp'), 'global'), 'isEnabled');
    probes['isp.isDefaultGateway'] = (entity) => invoke(property(entity, 'isp'), 'isDefaultGateway');
  }

  for (const fieldName of ['iappKey', 'radiusServerAddress', 'radiusServerPort', 'radiusSecret', 'mlo']) {
    if (property(sample, fieldName) instanceof BaseField) {
      probes[`${fieldName}.isAvailable`] = (entity) => invoke(property(entity, fieldName), 'isAvailable');
    }
  }

  if (typeof property(property(sample, 'mac'), 'getCurrentMac') === 'function') {
    probes['mac.getCurrentMac()'] = (entity) => invoke(property(entity, 'mac'), 'getCurrentMac');
  }

  if (has(sample, Deletable)) {
    probes['lifecycle.makeDeletionQueries'] = (entity) => invoke(property(entity, 'lifecycle'), 'makeDeletionQueries');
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
    ...optionalMethodProbes(sample as InterfaceEntity),
  };
}
