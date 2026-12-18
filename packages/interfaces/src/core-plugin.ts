import * as _ from 'lodash-es';
import type {Constructable} from './rci';
import type {EntityResolver, ModelPlugin} from './plugin.types';
import {
  type EntityDto,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
  type DeviceInterfaceType,
  showData,
} from './entity-model.types';
import {CommonEntity} from './entity/common.entity';
import {PortEntity} from './entity/port.entity';
import {L2tpEntity, PppoeEntity, PptpEntity} from './entity/tunnel';
import {DslEntity, IpvcEntity, PvcEntity} from './entity/dsl';
import {GigabitEthernetEntity, IpoeEntity, VlanEntity, XGigabitEthernetEntity} from './entity/ethernet';
import {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from './entity/wifi';
import {BridgeEntity} from './entity/bridge.entity';
import {ClatEntity, DsliteEntity, MaptEntity} from './entity/ip46';
import {SegmentEntity} from './entity/segment';
import {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from './entity/mobile';

const PRIORITY = {
  IPOE: 400,
  IPVC_DSL_ROOT: 310,
  IPVC: 300,
  SEGMENT: 200,
  TYPE: 100,
  COMMON: 0,
} as const;

const TYPE_ENTITIES: Array<[DeviceInterfaceType, Constructable<InterfaceEntityType>]> = [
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
  // We do not need a separate entity class for the `FastEthernet<N>` interface
  // because any Ethernet WAN configured on a FE device will require a VLAN interface
  // (for GE devices this is not true: by default, a WAN connection is configured
  // over `GigabitEthernet1` w/o VLAN)
  [DEVICE_INTERFACE_TYPE.FastEthernet, CommonEntity],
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
  priority: PRIORITY.TYPE,
  match: (dto) => entityType(dto) === type,
  ctor,
}));

export const corePlugin: ModelPlugin = {
  name: 'core',
  entities: [
    {
      // Ethernet connection
      id: 'core:ipoe',
      priority: PRIORITY.IPOE,
      match: (dto, _ctx, collection) => collection.ipoe.some((item) => item.id === entityId(dto)),
      ctor: IpoeEntity,
    },
    {
      // VDSL w/o inet VLAN -> 'Dsl0' is the 'inet ipvc'
      id: 'core:ipvc-dsl-root',
      priority: PRIORITY.IPVC_DSL_ROOT,
      match: (dto, ctx, collection) => {
        const id = entityId(dto);

        return collection.ipvc.some((item) => item.id === id) && id === ctx.getParentDslInterface();
      },
      ctor: DslEntity,
    },
    {
      // A part of a DSL connection
      id: 'core:ipvc',
      priority: PRIORITY.IPVC,
      match: (dto, _ctx, collection) => collection.ipvc.some((item) => item.id === entityId(dto)),
      ctor: IpvcEntity,
    },
    {
      // Network segment
      id: 'core:segment',
      priority: PRIORITY.SEGMENT,
      match: (dto) => _.has(dto, 'sc.iseg'),
      ctor: SegmentEntity,
    },
    ...typeResolvers,
    {
      id: 'core:common',
      priority: PRIORITY.COMMON,
      match: () => true,
      ctor: CommonEntity,
    },
  ],
};
