import {BridgeEntity} from '../../entity/bridge.entity';
import {IpoeEntity} from '../../entity/ethernet/ipoe.entity';
import {VlanEntity} from '../../entity/ethernet/vlan.entity';
import {GigabitEthernetEntity} from '../../entity/ethernet/gigabit-ethernet.entity';
import {XGigabitEthernetEntity} from '../../entity/ethernet/x-gigabit-ethernet.entity';
import {PortEntity} from '../../entity/port.entity';
import {SegmentEntity} from '../../entity/segment/segment.entity';
import {CommonEntity} from '../../entity/common.entity';
import {buildScenario, type ClassProbe, type ClassProbes} from '../harness';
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

const creationProbe = (ctor: typeof BridgeEntity | typeof VlanEntity, parentName?: string): ClassProbe => {
  return (ctx) => {
    const parent = parentName ? ctx.collection.find((entity) => entity.name === parentName) : undefined;
    const options = parent ? {parent} : undefined;
    const draft = ctx.model.createEntity(ctx.collection, ctor, options);

    return {name: draft.name, queries: draft.makeInsertionQueries()};
  };
};

function staticProbes(ctor: ClassProbes['ctor']): Record<string, ClassProbe> | undefined {
  if (ctor === BridgeEntity) {
    return {'lifecycle.makeCreationQueries': creationProbe(BridgeEntity)};
  }

  if (ctor === VlanEntity) {
    return {'lifecycle.makeCreationQueries': creationProbe(VlanEntity, 'GigabitEthernet0')};
  }

  if (ctor === IpoeEntity) {
    return {'creation.makeQueries': () => IpoeEntity.makeInsertionQueries(IPOE_CONFIG)};
  }

  if (ctor === SegmentEntity) {
    return {'creation.makeQueries': () => SegmentEntity.makeInsertionQueries(SEGMENT_CONFIG)};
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
  const sampleCollection = buildScenario('ethernet');

  return CLASS_ORDER.flatMap((ctor) => {
    const sample = sampleCollection.find((entity) => entity.constructor === ctor);

    if (!sample) {
      return [];
    }

    const classProbes: ClassProbes = {
      ctor,
      entity: baseEntityProbes(sample),
    };
    const statics = staticProbes(ctor);

    if (statics) {
      classProbes.static = statics;
    }

    return [classProbes];
  });
}
