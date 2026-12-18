import type {CommonEntity} from './entity/common.entity';
import type {PortEntity} from './entity/port.entity';
import type {L2tpEntity, PppoeEntity, PptpEntity} from './entity/tunnel';
import type {ClatEntity, DsliteEntity, MaptEntity} from './entity/ip46';
import type {BridgeEntity} from './entity/bridge.entity';
import type {GigabitEthernetEntity, IpoeEntity, VlanEntity, XGigabitEthernetEntity} from './entity/ethernet';
import type {DslEntity, IpvcEntity, PvcEntity} from './entity/dsl';
import type {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from './entity/wifi';
import type {SegmentEntity} from './entity/segment';
import type {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from './entity/mobile';
import {
  type GenericObject,
  type InterfaceIpoeReadConfiguration,
  type InterfaceIpvcReadConfiguration,
  type Values,
} from './rci';

export const DEVICE_INTERFACE_TYPE = {
  // - DSL -
  Dsl: 'Dsl',
  UsbDsl: 'UsbDsl',
  Pvc: 'Pvc',

  // - 3G/4G Modems -
  CdcEthernet: 'CdcEthernet',
  Yota: 'Yota',
  YotaOne: 'YotaOne',
  UsbModem: 'UsbModem',
  UsbLte: 'UsbLte',
  UsbQmi: 'UsbQmi',

  // - Ethernet HW -
  FastEthernet: 'FastEthernet',
  GigabitEthernet: 'GigabitEthernet',
  XGigabitEthernet: 'XGigabitEthernet', // 10G Ethernet switch
  Port: 'Port',

  // - Wi-Fi -
  WifiMaster: 'WifiMaster',
  AccessPoint: 'AccessPoint',
  WifiStation: 'WifiStation',

  // - Tunnels -
  PPPoE: 'PPPoE',
  PPTP: 'PPTP',
  L2TP: 'L2TP',

  // - other -
  Bridge: 'Bridge',
  Vlan: 'Vlan',

  MapT: 'MapT',
  DsLite: 'DsLite',
  Clat: 'Clat',
} as const;

export type DeviceInterfaceType = Values<typeof DEVICE_INTERFACE_TYPE>;

export const INTERLAYER_NAME = {
  IPOE: 'ipoe',
  ISEG: 'iseg',
  IPVC: 'ipvc',
} as const;

export type InterlayerName = Values<typeof INTERLAYER_NAME>;

// Special cases:
// - we want to show special l10n for the internal 4G modem
export const CUSTOM_INTERFACE_TYPE = {
  INTERNAL_QMI_MODEM: 'INTERNAL_QMI_MODEM',
  INTERNAL_LTE_MODEM: 'INTERNAL_LTE_MODEM',
} as const;

export type CustomInterfaceType = Values<typeof CUSTOM_INTERFACE_TYPE>;

export interface IpoeListItem extends InterfaceIpoeReadConfiguration {
  id: string;
}

export interface IpvcListItem extends InterfaceIpvcReadConfiguration {
  id: string;
}

/** Subset of `show interface` fields read by the entity model. */
export interface EntityShowData extends GenericObject {
  'id'?: string;
  'type'?: string;
  'link'?: string;
  'state'?: string;
  'connected'?: string;
  'index'?: number;
  'group'?: string;
  'uptime'?: number;
  'mac'?: unknown;
  'security-level'?: string;
  'traits'?: string[];
  'usedby'?: string[];
  'priority'?: number | string;
  'defaultgw'?: boolean;
  'address'?: string;
  'mask'?: string;
  'conflict'?: {interface?: string} | null;
  'ipv6'?: {addresses?: Array<{address: string}> | null} | null;
  'plugged'?: string;
  'imei'?: string;
  'product'?: string;
  'mobile'?: string;
  'apn'?: string;
  'operator'?: string;
  'signal-level'?: number | string;
  'sim'?: string;
  'pin-attempts'?: number | string;
  'phone'?: string;
  'embedded'?: unknown;
  'line'?: string;
  'no-carrier'?: number | string;
  'opmode'?: unknown;
  'tunnel-local-source'?: string;
  'tunnel-remote-destination'?: string;
  'label'?: string;
  'speed'?: unknown;
  'duplex'?: unknown;
  'auto-negotiation'?: unknown;
  'flow-control'?: unknown;
  'eee'?: unknown;
  'last-change'?: unknown;
  'sfp'?: {combo?: unknown; transceiver?: unknown} | null;
  'dfs'?: {cac?: unknown} | null;
  'clat'?: {'ipv6-address'?: string; 'ipv6-remote-prefix'?: string} | null;
  'map-t'?: {
    'ipv6-address'?: string;
    'rules'?: Array<{dmr?: string} | null> | null;
  } | null;
}

export interface EntityDto {
  sc: GenericObject; // saved configuration
  show: GenericObject; // status
}

/** Read the internally typed subset of `show` data without changing the public DTO shape. */
export const showData = (dto: EntityDto): EntityShowData | null | undefined => {
  return dto.show as EntityShowData | null | undefined;
};

export type EntityTypePart = InterlayerName | DeviceInterfaceType | CustomInterfaceType;

export interface EntityTypeInfo {
  parts: Array<EntityTypePart>;
  // If this flag is true, then any element in the `parts` array
  // will be treated as being "over IPsec" (e.g. L2TP/IPsec);
  // At this point we assume that in this scenario the `parts` array
  // will always contain a __single__ element (['L2TP'], ['IPIP'], ...).
  // If this assumption becomes invalid in the future,
  // we will have to change the basic `getTypeInfo` method and its overloads.
  overIpsec?: boolean;
}

export type Ip46Entity = MaptEntity | DsliteEntity | ClatEntity;

// instance can be created manually (we can guess next free name properly)
export type CreatableEntityType =
  | CdcEthernetEntity
  | UsbLteEntity
  | UsbModemEntity
  | UsbQmiEntity
  | YotaEntity
  | BridgeEntity
  | VlanEntity
  | PvcEntity
  | PptpEntity
  | L2tpEntity
  | PppoeEntity
  | MaptEntity
  | DsliteEntity
  | ClatEntity;

// instance can be created only via an interlayer
export type InterlayerEntityType =
  | IpoeEntity
  | IpvcEntity
  | SegmentEntity;

// can't be created or removed
export type IndestructibleEntityType =
  | PortEntity
  | WifiMasterEntity
  | AccessPointEntity
  | WifiStationEntity
  | GigabitEthernetEntity
  | XGigabitEthernetEntity;

// These entities can be removed, but cannot be created manually.
export type DeletableOnlyEntityType = CommonEntity | DslEntity;

export type InterfaceEntityType =
  | IndestructibleEntityType
  | DeletableOnlyEntityType
  | CreatableEntityType
  | InterlayerEntityType;
