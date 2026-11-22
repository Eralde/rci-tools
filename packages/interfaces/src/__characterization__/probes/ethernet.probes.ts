import {BridgeEntity} from '../../entity/bridge.entity';
import {IpoeEntity} from '../../entity/ethernet/ipoe.entity';
import {VlanEntity} from '../../entity/ethernet/vlan.entity';
import {GigabitEthernetEntity} from '../../entity/ethernet/gigabit-ethernet.entity';
import {XGigabitEthernetEntity} from '../../entity/ethernet/x-gigabit-ethernet.entity';
import {PortEntity} from '../../entity/port.entity';
import {SegmentEntity} from '../../entity/segment/segment.entity';
import {CommonEntity} from '../../entity/common.entity';
import type {InterfaceEntityType} from '../../entity-model.types';
import type {ClassProbe, ClassProbes} from '../harness';
import {lifecycleCreationProbe} from './creation.probes';
import {baseEntityProbes} from './base.probes';

const IPOE_CONFIG = {
  inet: {ports: ['0'], vlans: []},
  iptv: {ports: [], vlans: []},
  voip: {ports: [], vlans: []},
};

const SEGMENT_CONFIG = {
  vlan: '30',
  accessPorts: ['1'],
  trunkPorts: [],
  include: [],
};

function staticProbes(ctor: ClassProbes['ctor']): Record<string, ClassProbe> | undefined {
  if (ctor === BridgeEntity) {
    return {'lifecycle.makeCreationQueries': lifecycleCreationProbe(BridgeEntity)};
  }

  if (ctor === VlanEntity) {
    return {
      'lifecycle.makeCreationQueries': lifecycleCreationProbe(VlanEntity, (ctx) => {
        const parent = ctx.collection.find((entity) => entity.name === 'GigabitEthernet0');

        return parent ? {parent} : undefined;
      }),
    };
  }

  if (ctor === IpoeEntity) {
    return {'creation.makeQueries': () => IpoeEntity.creation.makeQueries(IPOE_CONFIG)};
  }

  if (ctor === SegmentEntity) {
    return {'creation.makeQueries': () => SegmentEntity.creation.makeQueries(SEGMENT_CONFIG)};
  }

  return undefined;
}

const CLASS_ORDER = [
  GigabitEthernetEntity,
  IpoeEntity,
  XGigabitEthernetEntity,
  PortEntity,
  VlanEntity,
  BridgeEntity,
  SegmentEntity,
  CommonEntity,
];

export function createEthernetProbes(): ClassProbes[] {
  return CLASS_ORDER.map((ctor) => {
    const classProbes: ClassProbes = {
      ctor,
      entity: (entity) => baseEntityProbes(entity as InterfaceEntityType),
    };
    const statics = staticProbes(ctor);

    if (statics) {
      classProbes.static = statics;
    }

    return classProbes;
  });
}
