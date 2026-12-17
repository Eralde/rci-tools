import {ClatEntity, DsliteEntity, MaptEntity} from '../../entity/ip46';
import {IpoeEntity} from '../../entity/ethernet/ipoe.entity';
import {L2tpEntity, PppoeEntity, PptpEntity} from '../../entity/tunnel';
import type {InterfaceEntityType} from '../../entity-model.types';
import type {ClassProbes} from '../harness';
import {lifecycleCreationProbe} from './creation.probes';
import {baseEntityProbes} from './base.probes';

function invoke(entity: unknown, name: string): unknown {
  const method = (entity as Record<string, unknown>)[name];

  if (typeof method !== 'function') {
    throw new Error(`Probe entity has no method "${name}"`);
  }

  return (method as () => unknown).call(entity);
}

const CLASS_ORDER = [L2tpEntity, PppoeEntity, PptpEntity, ClatEntity, DsliteEntity, MaptEntity];

export function createTunnelIp46Probes(): ClassProbes[] {
  return CLASS_ORDER.map((ctor) => {
    const classProbes: ClassProbes = {
      ctor,
      entity: (sample) => {
        const entity = baseEntityProbes(sample as InterfaceEntityType);

        if (ctor === L2tpEntity || ctor === PppoeEntity || ctor === PptpEntity) {
          entity['getViaEntity()'] = (current) => invoke(current, 'getViaEntity');
        } else {
          entity['isConnected()'] = (current) => invoke(current, 'isConnected');
          entity['getCurrentSource()'] = (current) => invoke(current, 'getCurrentSource');
          entity['getCurrentDestination()'] = (current) => invoke(current, 'getCurrentDestination');
        }

        return entity;
      },
    };

    if (ctor === L2tpEntity || ctor === PppoeEntity || ctor === PptpEntity) {
      classProbes.static = {'lifecycle.makeCreationQueries': lifecycleCreationProbe(ctor)};
    } else {
      classProbes.static = {
        'lifecycle.makeCreationQueries': lifecycleCreationProbe(ctor, (ctx) => {
          const parent = ctx.collection.entities.find((entity) => entity instanceof IpoeEntity);

          if (!(parent instanceof IpoeEntity)) {
            throw new Error(`Scenario "${ctx.scenario}" has no IpoeEntity parent`);
          }

          return {parent};
        }),
      };
    }

    return classProbes;
  });
}
