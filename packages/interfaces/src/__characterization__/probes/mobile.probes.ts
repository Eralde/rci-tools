import {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from '../../entity/mobile';
import {buildScenario, type ClassProbes} from '../harness';
import {baseEntityProbes} from './base.probes';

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

const CLASS_ORDER = [CdcEthernetEntity, YotaEntity, UsbLteEntity, UsbQmiEntity, UsbModemEntity];
const MOBILE_METHODS = [
  'isPlugged',
  'getCurrentImei',
  'getCurrentModemName',
  'getCurrentStandard',
  'getCurrentApn',
  'getCurrentOperatorName',
  'getCurrentSignalLevel',
  'getCurrentPhone',
];

export function createMobileProbes(): ClassProbes[] {
  const sampleCollection = buildScenario('mobile');

  return CLASS_ORDER.flatMap((ctor) => {
    const sample = sampleCollection.find((entity) => entity.constructor === ctor);

    if (!sample) {
      return [];
    }

    const entity = baseEntityProbes(sample);

    for (const method of MOBILE_METHODS) {
      if (typeof property(sample, method) === 'function') {
        entity[`mobile.${method}()`] = (current) => invoke(current, method);
      }
    }

    if (typeof property(sample, 'rebootUsbDevice') === 'function') {
      entity['mobile.rebootUsbDevice(5)'] = (current) => invoke(current, 'rebootUsbDevice', 5);
    }

    if (typeof property(sample, 'getSimState') === 'function') {
      entity['mobile.getSimState()'] = (current) => invoke(current, 'getSimState');
      entity['mobile.getPinAttemptsCount()'] = (current) => invoke(current, 'getPinAttemptsCount');
      entity['mobile.getSetPinCodeQueries(\'1234\')'] = (current) => invoke(current, 'getSetPinCodeQueries', '1234');
    }

    if (typeof property(property(sample, 'global'), 'isEnabled') === 'boolean') {
      entity['isp.global.isEnabled'] = (current) => property(property(current, 'global'), 'isEnabled');
    }

    return [{ctor, entity}];
  });
}
