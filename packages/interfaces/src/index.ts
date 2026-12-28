// Model construction and runtime inputs.
export {createEntityModel} from './entity-model';
export {fromResults, snapshotQueries} from './snapshot-recipe';
export type {SnapshotQuery, SnapshotQueryGroup, SnapshotQueryKey, SnapshotResults} from './snapshot-recipe';
// Pure per-interface reads outside the collection snapshot.
export {interfaceRrd} from './reads/interface-rrd';
export type {InterfaceRrdAttribute} from './reads/interface-rrd';
export {interfaceStat} from './reads/interface-stat';
export type {InterfaceStat} from './reads/interface-stat';
export {portPhy} from './reads/port-phy';
export type {PortPhy} from './reads/port-phy';
export {readBatch} from './reads/read-batch';
export type {InterfaceReadBatch, InterfaceReadResult} from './reads/read-batch';
export type {InterfaceRead, InterfaceTarget} from './reads/interface-read';
export {KNOWN_COMPONENT, KNOWN_FEATURE} from './context';
export type {DeviceResponses, EntityModel, EntityModelOptions} from './entity-model';
export {InterfaceCollection} from './collection';
export type {CreateEntityOptions, InterfaceCollectionOptions} from './collection';
export type {DeviceProfile, ModelContext, ModelLogger} from './context';
export type {EntityResolver, ModelPlugin} from './plugin.types';
export {replaceEntityClass} from './entity-replacement';
export type {EntityClassReplacement} from './entity-replacement';

// Entity classes and the types used by the model and entity signatures.
export {AccessPointEntity} from './entity/wifi/access-point.entity';
export {BridgeEntity} from './entity/bridge.entity';
export {CdcEthernetEntity} from './entity/mobile/cdc-ethernet.entity';
export {ClatEntity} from './entity/ip46/clat.entity';
export {CommonEntity} from './entity/common.entity';
export {DslEntity} from './entity/dsl/dsl.entity';
export {DsliteEntity} from './entity/ip46/dslite.entity';
export {FastEthernetEntity} from './entity/ethernet/fast-ethernet.entity';
export {GigabitEthernetEntity} from './entity/ethernet/gigabit-ethernet.entity';
export {IpoeEntity} from './entity/ethernet/ipoe.entity';
export {getIpvcTypeInfo, IpvcEntity} from './entity/dsl/ipvc.entity';
export {InterfaceEntity} from './entity/interface.entity';
export {L2tpEntity} from './entity/tunnel/l2tp.entity';
export {MaptEntity} from './entity/ip46/mapt.entity';
export {PppoeEntity} from './entity/tunnel/pppoe.entity';
export {PptpEntity} from './entity/tunnel/pptp.entity';
export {PortEntity} from './entity/port.entity';
export type {PortLink, PortMedium, PortSfp, SfpDdmi, SfpModule} from './entity/port.entity';
export {PvcEntity} from './entity/dsl/pvc.entity';
export {SegmentEntity} from './entity/segment/segment.entity';
export {UsbLteEntity} from './entity/mobile/usb-lte.entity';
export {UsbModemEntity} from './entity/mobile/usb-modem.entity';
export {UsbQmiEntity} from './entity/mobile/usb-qmi.entity';
export {VlanEntity} from './entity/ethernet/vlan.entity';
export {WifiMasterEntity} from './entity/wifi/wifi-master.entity';
export {WifiStationEntity} from './entity/wifi/wifi-station.entity';
export {WireguardEntity} from './entity/wireguard.entity';
export {XGigabitEthernetEntity} from './entity/ethernet/x-gigabit-ethernet.entity';
export {YotaEntity} from './entity/mobile/yota.entity';
export type {EntityCore} from './entity-core';
export type {
  CoreEntityType,
  CoreInterfaceType,
  CreatableEntityType,
  CustomInterfaceType,
  DeletableOnlyEntityType,
  DeviceInterfaceType,
  EntityDto,
  EntityRegistry,
  EntityTypeInfo,
  EntityTypePart,
  IndestructibleEntityType,
  InterfaceEntityType,
  InterfaceTypeRegistry,
  InterlayerEntityType,
  InterlayerName,
  IpoeListItem,
  IpvcListItem,
  RegisteredCreatableEntityType,
} from './entity-model.types';
export type {InterfaceTrait} from './interface-trait';
export {CUSTOM_INTERFACE_TYPE, DEVICE_INTERFACE_TYPE, INTERLAYER_NAME} from './entity-model.types';
export {PVC_SUFFIX, VLAN_SUFFIX} from './entity-model.constants';

// Capabilities and capability type helpers.
export {Capability, has} from './capability';
export type {AssertNever, CapabilityClass, KeyMismatches, KeyOf, With} from './capability';
export {
  CELLULAR_MODE,
  Creatable,
  Deletable,
  DslLink,
  ExtendedMobile,
  Igmp,
  Include,
  InterlayerDeletable,
  Ipv4,
  Ipv6,
  IpvcDeletable,
  Isp,
  Mac,
  Mobile,
  Roles,
  SimMobile,
  Wifi,
  Wireguard,
  WireguardPeer,
} from './capabilities';
export type {
  InterlayerCreation,
  WireguardAllowedAddress,
  WireguardNewPeer,
  WireguardPeerChanges,
} from './capabilities';

// Fields reachable from entities and the field requirement API.
export {
  AdjustMssField,
  ApnField,
  AUTH_TYPE,
  AuthField,
  BaseField,
  BooleanField,
  ChannelField,
  component,
  CompositeField,
  ConnectField,
  custom,
  DslIspProfileField,
  EnumField,
  feature,
  IpGlobalField,
  IpoeField,
  IpRemoteField,
  Ipv4AddressField,
  Ipv6AddressField,
  Ipv6NameServerField,
  Ipv6PrefixField,
  IpvcField,
  IpvcRolesField,
  IsegField,
  MacAddressField,
  NumberField,
  ObjectListField,
  OpmodeField,
  SecurityLevelField,
  StandbyField,
  StringField,
  unavailable,
  ViaField,
  WifiEncryptionField,
  WrappedStringField,
} from './fields';
export type {
  AddressConfigModel,
  ApnModel,
  AuthModel,
  AuthType,
  DslIspProfileModel,
  FieldOptions,
  FieldRequirement,
  IpGlobalModel,
  Ipv6NameServerItem,
  IpvcModel,
  IsegModel,
  ListenPortField,
  MacAddress,
  MinimalIpoeModel,
  NetworkIpoeModel,
  NetworkIpoeRole,
  OpmodeModel,
  RciListType,
  ReadableField,
  StandbyConfiguration,
  WritableField,
  WifiEncryptionConfiguration,
} from './fields';

// Entity status values and public status result types.
export {ENTITY_STATUS, STATUS_TYPE} from './entity-status/status.types';
export type {
  CoreEntityStatus,
  EntityStatus,
  EntityStatusInfo,
  EntityStatusKind,
  EntityStatusRegistry,
  LayerProcessor,
  LayerProcessorConf,
  ProcessLayerArgument,
  StatusType,
} from './entity-status/status.types';
export {StatusProcessor} from './entity-status/status-processor';

// RCI model types shared with the public entity and field signatures.
export {
  CELLULAR_STANDARD,
  MOBILE_PDP,
  NETWORK_ROLE,
  SECURITY_LEVEL,
  SIM_CARD_STATE,
  WIFI_BAND,
  WIFI_ENCRYPTION,
} from './rci/constants';
export type {
  CellularStandard,
  MobilePdp,
  NetworkRole,
  SecurityLevel,
  SimCardState,
  WifiBand,
  WifiEncryption,
} from './rci/constants';
export type {
  InterfaceIpoeConfiguration,
  InterfaceIpoeReadConfiguration,
  InterfaceIpvcConfiguration,
  InterfaceIpvcReadConfiguration,
  InterfaceIsegConfiguration,
  InterfaceIsegReadConfiguration,
  InterfaceStatusDetails,
  Ipv6AddressValue,
  Ipv6NameServerValue,
  Ipv6PrefixValue,
  LayerDetailsItem,
  LayerName,
  LayerStatus,
} from './rci/types';
export type {DnsServerRecord} from './helpers/dns-server.helper';
export type {RciQuery} from '@rci-tools/core';
export type {RoleItem, RoleListField} from './fields';
