import {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from '../../entity/mobile';
import type {InterfaceEntityType} from '../../entity-model.types';
import type {InterfaceEntity} from '../../entity/interface.entity';
import type {ClassProbes} from '../harness';
import {lifecycleCreationProbe} from './creation.probes';
import {baseEntityProbes} from './base.probes';
import {Mobile, SimMobile} from '../../capabilities/mobile';
import {has} from '../../capability';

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
];

export function createMobileProbes(): ClassProbes[] {
  return CLASS_ORDER.map((ctor) => ({
    ctor,
    entity: (sample) => {
      const entity = baseEntityProbes(sample as InterfaceEntityType);

      if (has(sample as InterfaceEntity, Mobile)) {
        for (const method of MOBILE_METHODS) {
          entity[`mobile.${method}()`] = (current) => invoke(property(current, 'mobile'), method);
        }
      }

      if (property(sample, 'mobile') instanceof SimMobile) {
        entity['mobile.getSimState()'] = (current) => invoke(property(current, 'mobile'), 'getSimState');
        entity['mobile.getPinAttemptsCount()'] = (current) =>
          invoke(property(current, 'mobile'), 'getPinAttemptsCount');
        entity['mobile.getSetPinCodeQueries(\'1234\')'] = (current) => {
          return invoke(property(current, 'mobile'), 'getSetPinCodeQueries', '1234');
        };
      }

      if (property(sample, 'mobile') instanceof Mobile) {
        entity['mobile.rebootUsbDevice(5)'] = (current) => invoke(property(current, 'mobile'), 'rebootUsbDevice', 5);
      }

      if (typeof property(property(sample, 'mobile'), 'getCurrentPhone') === 'function') {
        entity['mobile.getCurrentPhone()'] = (current) => invoke(property(current, 'mobile'), 'getCurrentPhone');
      }

      return entity;
    },
    static: {'lifecycle.makeCreationQueries': lifecycleCreationProbe(ctor)},
  }));
}
