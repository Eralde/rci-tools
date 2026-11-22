import {SegmentEntity} from '../../entity/segment/segment.entity';
import {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from '../../entity/wifi';
import {WIFI_ENCRYPTION} from '../../rci';
import type {InterfaceEntityType} from '../../entity-model.types';
import {buildScenario, type ClassProbes} from '../harness';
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
    'wifi.band()': (entity) => invoke(entity, 'band'),
    'wifi.passkeyToShow()': (entity) => invoke(entity, 'passkeyToShow'),
    'wifi.encryption()': (entity) => invoke(entity, 'encryption'),
    'wifi.defaultWepKey()': (entity) => invoke(entity, 'defaultWepKey'),
    'wifi.wepKeys()': (entity) => invoke(entity, 'wepKeys'),
    'wifi.getMasterEntity()': (entity) => invoke(entity, 'getMasterEntity'),
    ...Object.values(WIFI_ENCRYPTION).reduce<Record<string, (entity: unknown) => unknown>>((probes, encryption) => {
      probes[`wifi.getEncryptionQueries(${encryption})`] = (entity) => {
        return invoke(entity, 'getEncryptionQueries', encryption, 'REDACTED');
      };

      return probes;
    }, {}),
  };
}

const CLASS_ORDER = [WifiMasterEntity, AccessPointEntity, WifiStationEntity, SegmentEntity];

export function createWifiProbes(): ClassProbes[] {
  const sampleCollection = buildScenario('wifi');

  return CLASS_ORDER.flatMap((ctor) => {
    const sample = sampleCollection.find((entity) => entity.constructor === ctor);

    if (!sample) {
      return [];
    }

    const entity = baseEntityProbes(sample as InterfaceEntityType);

    if (ctor === WifiMasterEntity) {
      entity['wifi.band()'] = (current) => invoke(current, 'band');
      entity['getRemainingDfsCheckDuration()'] = (current) => invoke(current, 'getRemainingDfsCheckDuration');
    }

    if (ctor === AccessPointEntity || ctor === WifiStationEntity) {
      Object.assign(entity, wifiTraitProbes());
    }

    if (ctor === WifiStationEntity) {
      entity['mobile.getBand()'] = (current) => invoke(current, 'getBand');
      entity['mobile.getCurrentSsid()'] = (current) => invoke(current, 'getCurrentSsid');
      entity['isp.getPriority()'] = (current) => invoke(current, 'getPriority');
      entity['isp.global.isAvailable'] = (current) => invoke(current, 'canBeGlobal');
      entity['isp.global.isEnabled'] = (current) => invoke(current, 'isGlobal');
    }

    return ctor === SegmentEntity
      ? [{ctor, entity, static: {'creation.makeQueries': () => SegmentEntity.makeInsertionQueries(SEGMENT_CONFIG)}}]
      : [{ctor, entity}];
  });
}
