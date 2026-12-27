import * as _ from 'lodash-es';
import type {Constructable} from './rci';
import type {EntityResolver, ModelPlugin} from './plugin.types';
import {
  type CoreEntityType,
  type CoreInterfaceType,
  DEVICE_INTERFACE_TYPE,
  type EntityDto,
  showData,
} from './entity-model.types';
import {CommonEntity} from './entity/common.entity';
import {PortEntity} from './entity/port.entity';
import {L2tpEntity, PppoeEntity, PptpEntity} from './entity/tunnel';
import {DslEntity, IpvcEntity, PvcEntity} from './entity/dsl';
import {
  FastEthernetEntity,
  GigabitEthernetEntity,
  IpoeEntity,
  VlanEntity,
  XGigabitEthernetEntity,
} from './entity/ethernet';
import {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from './entity/wifi';
import {BridgeEntity} from './entity/bridge.entity';
import {ClatEntity, DsliteEntity, MaptEntity} from './entity/ip46';
import {SegmentEntity} from './entity/segment';
import {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from './entity/mobile';
import {WireguardEntity} from './entity/wireguard.entity';

export const CORE_RESOLVER_PRIORITY = {
  IPOE: 400,
  IPVC_DSL_ROOT: 310,
  IPVC: 300,
  SEGMENT: 200,
  TYPE: 100,
  // Future built-in types must stay below plugins so plugin classes keep working after package updates.
  NEW_TYPE: 0.5,
  COMMON: 0,
} as const;

const TYPE_ENTITIES: Array<[CoreInterfaceType, Constructable<CoreEntityType>]> = [
  [DEVICE_INTERFACE_TYPE.Dsl, DslEntity],
  [DEVICE_INTERFACE_TYPE.UsbDsl, DslEntity],
  [DEVICE_INTERFACE_TYPE.Pvc, PvcEntity],

  [DEVICE_INTERFACE_TYPE.CdcEthernet, CdcEthernetEntity],
  [DEVICE_INTERFACE_TYPE.Yota, YotaEntity],
  [DEVICE_INTERFACE_TYPE.UsbModem, UsbModemEntity],
  [DEVICE_INTERFACE_TYPE.UsbLte, UsbLteEntity],
  [DEVICE_INTERFACE_TYPE.UsbQmi, UsbQmiEntity],

  [DEVICE_INTERFACE_TYPE.XGigabitEthernet, XGigabitEthernetEntity],
  [DEVICE_INTERFACE_TYPE.GigabitEthernet, GigabitEthernetEntity],
  [DEVICE_INTERFACE_TYPE.FastEthernet, FastEthernetEntity],
  [DEVICE_INTERFACE_TYPE.Port, PortEntity],

  [DEVICE_INTERFACE_TYPE.WifiMaster, WifiMasterEntity],
  [DEVICE_INTERFACE_TYPE.AccessPoint, AccessPointEntity],
  [DEVICE_INTERFACE_TYPE.WifiStation, WifiStationEntity],

  [DEVICE_INTERFACE_TYPE.PPPoE, PppoeEntity],
  [DEVICE_INTERFACE_TYPE.PPTP, PptpEntity],
  [DEVICE_INTERFACE_TYPE.L2TP, L2tpEntity],

  [DEVICE_INTERFACE_TYPE.Bridge, BridgeEntity],
  [DEVICE_INTERFACE_TYPE.Vlan, VlanEntity],

  [DEVICE_INTERFACE_TYPE.MapT, MaptEntity],
  [DEVICE_INTERFACE_TYPE.DsLite, DsliteEntity],
  [DEVICE_INTERFACE_TYPE.Clat, ClatEntity],
];

const entityId = (dto: EntityDto): string | undefined => {
  return showData(dto)?.id;
};

const entityType = (dto: EntityDto): string | undefined => {
  return showData(dto)?.type;
};

const typeResolvers: EntityResolver[] = TYPE_ENTITIES.map(([type, ctor]) => ({
  id: `core:type:${type}`,
  // Keep current types at TYPE; add new built-in types with NEW_TYPE priority.
  priority: CORE_RESOLVER_PRIORITY.TYPE,
  match: (dto) => entityType(dto) === type,
  ctor,
}));

export const corePlugin: ModelPlugin = {
  name: 'core',
  entities: [
    {
      // Ethernet connection
      id: 'core:ipoe',
      priority: CORE_RESOLVER_PRIORITY.IPOE,
      match: (dto, _ctx, collection) => collection.ipoe.some((item) => item.id === entityId(dto)),
      ctor: IpoeEntity,
    },
    {
      // VDSL w/o inet VLAN -> 'Dsl0' is the 'inet ipvc'
      id: 'core:ipvc-dsl-root',
      priority: CORE_RESOLVER_PRIORITY.IPVC_DSL_ROOT,
      match: (dto, ctx, collection) => {
        const id = entityId(dto);

        return collection.ipvc.some((item) => item.id === id) && id === ctx.getParentDslInterface();
      },
      ctor: DslEntity,
    },
    {
      // A part of a DSL connection
      id: 'core:ipvc',
      priority: CORE_RESOLVER_PRIORITY.IPVC,
      match: (dto, _ctx, collection) => collection.ipvc.some((item) => item.id === entityId(dto)),
      ctor: IpvcEntity,
    },
    {
      // Network segment
      id: 'core:segment',
      priority: CORE_RESOLVER_PRIORITY.SEGMENT,
      match: (dto) => _.has(dto, 'sc.iseg'),
      ctor: SegmentEntity,
    },
    ...typeResolvers,
    {
      // New built-in type: below plugin priorities, so a plugin class still wins.
      id: 'core:type:Wireguard',
      priority: CORE_RESOLVER_PRIORITY.NEW_TYPE,
      match: (dto) => entityType(dto) === DEVICE_INTERFACE_TYPE.Wireguard,
      ctor: WireguardEntity,
    },
    {
      id: 'core:common',
      priority: CORE_RESOLVER_PRIORITY.COMMON,
      match: () => true,
      ctor: CommonEntity,
    },
  ],
};
