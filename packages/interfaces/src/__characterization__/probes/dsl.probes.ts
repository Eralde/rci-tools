import {DslEntity, IpvcEntity, PvcEntity} from '../../entity/dsl';
import type {IpvcModel} from '../../fields';
import type {InterfaceEntityType} from '../../entity-model.types';
import type {InterfaceEntity} from '../../entity/interface.entity';
import type {ClassProbes} from '../harness';
import {lifecycleCreationProbe} from './creation.probes';
import {baseEntityProbes} from './base.probes';
import {DslLink} from '../../capabilities/dsl-link';
import {has} from '../../capability';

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
  return CLASS_ORDER.map((ctor) => {
    const classProbes: ClassProbes = {
      ctor,
      entity: (sample) => {
        const entity = baseEntityProbes(sample as InterfaceEntityType);

        if (has(sample as InterfaceEntity, DslLink)) {
          entity['dsl.getParentDslEntity()'] = (current) => invoke(property(current, 'dsl'), 'getParentDslEntity');
          entity['dsl.getInetIpvc()'] = (current) => invoke(property(current, 'dsl'), 'getInetIpvc');
          entity['dsl.makeIpvcQueries(model)'] = (current) =>
            invoke(property(current, 'dsl'), 'makeIpvcQueries', IPVC_MODEL);
        }

        if (typeof property(sample, 'getCurrentOpmode') === 'function') {
          entity['getCurrentOpmode()'] = (current) => invoke(current, 'getCurrentOpmode');
        }

        if (typeof property(sample, 'isIpvc') === 'boolean') {
          entity['isIpvc'] = (current) => property(current, 'isIpvc');
        }

        const ipvc = property(sample, 'ipvc');

        if (ipvc) {
          entity['ipvc.readConfig()'] = (current) => invoke(property(current, 'ipvc'), 'readConfig');
          entity['ipvc.getBridge()'] = (current) => invoke(property(current, 'ipvc'), 'getBridge');
          entity['ipvc.roles.readConfig()'] = (current) => {
            return invoke(property(property(current, 'ipvc'), 'roles'), 'readConfig');
          };
        }

        return entity;
      },
    };

    if (ctor === PvcEntity) {
      classProbes.static = {'lifecycle.makeCreationQueries': lifecycleCreationProbe(PvcEntity)};
    }

    if (ctor === IpvcEntity) {
      classProbes.static = {
        'creation.makeQueries': (ctx) => {
          const parent = ctx.collection.entities.find((entity) => entity instanceof DslEntity);

          if (!(parent instanceof DslEntity)) {
            throw new Error(`Scenario "${ctx.scenario}" has no DslEntity parent`);
          }

          return IpvcEntity.creation.makeQueries({config: IPVC_MODEL, parent});
        },
      };
    }

    return classProbes;
  });
}
