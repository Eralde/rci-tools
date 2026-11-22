import {DslEntity, IpvcEntity, PvcEntity} from '../../entity/dsl';
import type {IpvcModel} from '../../fields';
import {buildScenario, type ClassProbes} from '../harness';
import {baseEntityProbes} from './base.probes';

const IPVC_MODEL: IpvcModel = {
  role: 'inet',
  vpi: '8',
  vci: '35',
  encapsulation: 'llc',
  vlan: '0',
  ports: ['Dsl0/Pvc0'],
  vlanOverPvc: false,
};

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

const CLASS_ORDER = [DslEntity, IpvcEntity, PvcEntity];

export function createDslProbes(): ClassProbes[] {
  const sampleCollection = buildScenario('dsl');

  return CLASS_ORDER.flatMap((ctor) => {
    const sample = sampleCollection.find((entity) => entity.constructor === ctor);

    if (!sample) {
      return [];
    }

    const entity = baseEntityProbes(sample);

    if (typeof property(sample, 'getParentDslEntity') === 'function') {
      entity['dsl.getParentDslEntity()'] = (current) => invoke(current, 'getParentDslEntity');
      entity['dsl.getInetIpvc()'] = (current) => invoke(current, 'getInetIpvc');
      entity['dsl.makeIpvcQueries(model)'] = (current) => invoke(current, 'makeIpvcQueries', IPVC_MODEL);
    }

    if (typeof property(sample, 'getCurrentOpmode') === 'function') {
      entity['dsl.getCurrentOpmode()'] = (current) => invoke(current, 'getCurrentOpmode');
    }

    if (typeof property(sample, 'isIpvc') === 'boolean') {
      entity['dsl.isIpvc'] = (current) => property(current, 'isIpvc');
    }

    const ipvc = property(sample, 'ipvc');

    if (ipvc) {
      entity['ipvc.readConfig()'] = (current) => invoke(property(current, 'ipvc'), 'readConfig');
      entity['ipvc.getBridge()'] = (current) => invoke(property(current, 'ipvc'), 'getBridge');
      entity['ipvc.roles.readConfig()'] = (current) => invoke(property(property(current, 'ipvc'), 'roles'), 'readConfig');
    }

    return [{ctor, entity}];
  });
}
