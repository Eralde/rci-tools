import {ClatEntity, DsliteEntity, MaptEntity} from '../../entity/ip46';
import {L2tpEntity, PppoeEntity, PptpEntity} from '../../entity/tunnel';
import {buildScenario, type ClassProbes} from '../harness';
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
  const sampleCollection = buildScenario('tunnel-ip46');

  return CLASS_ORDER.flatMap((ctor) => {
    const sample = sampleCollection.find((entity) => entity.constructor === ctor);

    if (!sample) {
      return [];
    }

    const entity = baseEntityProbes(sample);

    if (ctor === L2tpEntity || ctor === PppoeEntity || ctor === PptpEntity) {
      entity['getViaEntity()'] = (current) => invoke(current, 'getViaEntity');
    } else {
      entity['isConnected()'] = (current) => invoke(current, 'isConnected');
      entity['getCurrentSource()'] = (current) => invoke(current, 'getCurrentSource');
      entity['getCurrentDestination()'] = (current) => invoke(current, 'getCurrentDestination');
    }

    return [{ctor, entity}];
  });
}
