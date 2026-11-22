import {SegmentEntity} from '../../entity/segment/segment.entity';
import {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from '../../entity/wifi';
import {WIFI_ENCRYPTION} from '../../rci';
import type {InterfaceEntityType} from '../../entity-model.types';
import type {ClassProbes} from '../harness';
import {baseEntityProbes} from './base.probes';

const SEGMENT_CONFIG = {
  vlan: '30',
  accessPorts: ['1'],
  trunkPorts: [],
  include: [],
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

function wifiTraitProbes(): Record<string, (entity: unknown) => unknown> {
  return {
    'wifi.band()': (entity) => invoke(property(entity, 'wifi'), 'band'),
    'wifi.passkeyToShow()': (entity) => invoke(property(entity, 'wifi'), 'passkeyToShow'),
    'wifi.encryption()': (entity) => invoke(property(entity, 'wifi'), 'encryption'),
    'wifi.defaultWepKey()': (entity) => invoke(property(entity, 'wifi'), 'defaultWepKey'),
    'wifi.wepKeys()': (entity) => invoke(property(entity, 'wifi'), 'wepKeys'),
    'wifi.getMasterEntity()': (entity) => invoke(property(entity, 'wifi'), 'getMasterEntity'),
    ...Object.values(WIFI_ENCRYPTION).reduce<Record<string, (entity: unknown) => unknown>>((probes, encryption) => {
      probes[`wifi.getEncryptionQueries(${encryption})`] = (entity) => {
        return invoke(property(entity, 'wifi'), 'getEncryptionQueries', encryption, 'REDACTED');
      };

      return probes;
    }, {}),
  };
}

const CLASS_ORDER = [WifiMasterEntity, AccessPointEntity, WifiStationEntity, SegmentEntity];

export function createWifiProbes(): ClassProbes[] {
  return CLASS_ORDER.map((ctor) => {
    const classProbes: ClassProbes = {
      ctor,
      entity: (sample) => {
        const entity = baseEntityProbes(sample as InterfaceEntityType);

        if (ctor === WifiMasterEntity) {
          entity['band()'] = (current) => invoke(current, 'band');
          entity['getRemainingDfsCheckDuration()'] = (current) => invoke(current, 'getRemainingDfsCheckDuration');
        }

        if (ctor === AccessPointEntity || ctor === WifiStationEntity) {
          Object.assign(entity, wifiTraitProbes());
        }

        if (ctor === WifiStationEntity) {
          entity['getBand()'] = (current) => invoke(current, 'getBand');
          entity['getCurrentSsid()'] = (current) => invoke(current, 'getCurrentSsid');
        }

        return entity;
      },
    };

    if (ctor === SegmentEntity) {
      classProbes.static = {'creation.makeQueries': () => SegmentEntity.creation.makeQueries(SEGMENT_CONFIG)};
    }

    return classProbes;
  });
}
