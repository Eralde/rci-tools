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
export type {ModelContext, ModelLogger, RuntimeInput} from './context';
export type {EntityResolver, ModelPlugin} from './plugin.types';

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
export {XGigabitEthernetEntity} from './entity/ethernet/x-gigabit-ethernet.entity';
export {YotaEntity} from './entity/mobile/yota.entity';
export type {EntityCore} from './entity-core';
export type {
  CreatableEntityType,
  CustomInterfaceType,
  DeletableOnlyEntityType,
  DeviceInterfaceType,
  EntityDto,
  EntityTypeInfo,
  EntityTypePart,
  IndestructibleEntityType,
  InterfaceEntityType,
  InterlayerEntityType,
  InterlayerName,
  IpoeListItem,
  IpvcListItem,
} from './entity-model.types';
export type {InterfaceTrait} from './interface-trait';
export {CUSTOM_INTERFACE_TYPE, DEVICE_INTERFACE_TYPE, INTERLAYER_NAME} from './entity-model.types';
export {PVC_SUFFIX, VLAN_SUFFIX} from './entity-model.constants';

// Capabilities and capability type helpers.
export {Capability, has} from './capability';
export type {AssertNever, CapabilityClass, KeyMismatches, KeyOf, With} from './capability';
export {Creatable, Deletable, InterlayerDeletable, IpvcDeletable} from './capabilities/lifecycle';
export type {InterlayerCreation} from './capabilities/lifecycle';
export {DslLink} from './capabilities/dsl-link';
export {CELLULAR_MODE, ExtendedMobile, Mobile, SimMobile} from './capabilities/mobile';
export type {MobileConnectionInfo} from './capabilities/mobile';
export {Igmp} from './capabilities/igmp';
export {Include} from './capabilities/include';
export {Ipv4} from './capabilities/ipv4';
export {Ipv6} from './capabilities/ipv6';
export {Isp} from './capabilities/isp';
export {Roles} from './capabilities/roles';
export type {WepKey, WepKeys} from './capabilities/wifi';
export {Wifi} from './capabilities/wifi';

// Fields reachable from entities and the field requirement API.
export {BaseField} from './fields/_base.field';
export type {FieldOptions} from './fields/_base.field';
export type {ReadableField, WritableField} from './fields/_field.interface';
export {AUTH_TYPE, AuthField} from './fields/auth.field';
export type {AuthModel, AuthType} from './fields/auth.field';
export {BooleanField} from './fields/basic/boolean.field';
export {EnumField} from './fields/basic/enum.field';
export {StringField} from './fields/basic/string.field';
export {WrappedStringField} from './fields/basic/wrapped.string.field';
export {ChannelField} from './fields/channel.field';
export {DslIspProfileField} from './fields/dsl/dsl-isp-profile.field';
export type {DslIspProfileModel} from './fields/dsl/dsl-isp-profile.field';
export {IpvcField} from './fields/dsl/ipvc.field';
export type {IpvcModel} from './fields/dsl/ipvc.types';
export {IpvcRolesField} from './fields/dsl/ipvc-roles.field';
export {OpmodeField} from './fields/dsl/opmode.field';
export type {OpmodeModel} from './fields/dsl/opmode.field';
export {component, custom, feature, unavailable} from './fields/requirements';
export type {FieldRequirement} from './fields/requirements';
export {AdjustMssField} from './fields/ip/adjust-mss.field';
export {Ipv4AddressField} from './fields/ip/ip.address.field';
export type {AddressConfigModel} from './fields/ip/ip.address.field';
export {IpGlobalField} from './fields/ip/ip.global.field';
export type {IpGlobalModel} from './fields/ip/ip.global.field';
export {IpRemoteField} from './fields/ip/ip.remote.field';
export {IpoeField} from './fields/ipoe/ipoe.field';
export type {MinimalIpoeModel, NetworkIpoeModel, NetworkIpoeRole} from './fields/ipoe/ipoe.types';
export {IsegField} from './fields/iseg/iseg.field';
export type {IsegModel} from './fields/iseg/iseg.types';
export {ObjectListField} from './fields/list/object.list.field';
export type {RciListType} from './fields/list/list.types';
export {MAC_ADDRESS_MODE, MacAddressField} from './fields/mac.address.field';
export type {MacAddressConfiguration} from './fields/mac.address.field';
export {ApnField} from './fields/mobile/apn.field';
export type {ApnModel} from './fields/mobile/apn.field';
export {ConnectField} from './fields/mobile/connect.field';
export {Ipv6AddressField, Ipv6NameServerField, Ipv6PrefixField} from './fields/ipv6';
export type {Ipv6NameServerItem} from './fields/ipv6';
export {StandbyField} from './fields/standby.field';
export type {StandbyConfiguration} from './fields/standby.field';
export {ViaField} from './fields/via.field';

// Entity status values and public status result types.
export {ENTITY_STATUS, STATUS_TYPE} from './entity-status/status.types';
export type {
  EntityStatus,
  EntityStatusInfo,
  EntityStatusKind,
  LayerProcessor,
  LayerProcessorConf,
  ProcessLayerArgument,
  StatusType,
} from './entity-status/status.types';
export {StatusProcessor} from './entity-status/status-processor';

// RCI model types shared with the public entity and field signatures.
export {CELLULAR_STANDARD, MOBILE_PDP, NETWORK_ROLE, SIM_CARD_STATE, WIFI_BAND, WIFI_ENCRYPTION} from './rci/constants';
export type {CellularStandard, MobilePdp, NetworkRole, SimCardState, WifiBand, WifiEncryption} from './rci/constants';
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
