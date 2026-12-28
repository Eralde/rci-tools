import {expectTypeOf} from 'vitest';
import type {
  AccessPointEntity,
  AddressConfigModel,
  AdjustMssField,
  ApnField,
  ApnModel,
  AssertNever,
  AuthField,
  AuthModel,
  AuthType,
  BaseField,
  BooleanField,
  BridgeEntity,
  CELLULAR_MODE,
  Capability,
  CapabilityClass,
  CdcEthernetEntity,
  CellularStandard,
  ChannelField,
  ClatEntity,
  CommonEntity,
  CompositeField,
  ConnectField,
  // @ts-expect-error internal
  Constructable,
  CoreEntityStatus,
  CoreEntityType,
  CoreInterfaceType,
  Creatable,
  CreatableEntityType,
  CreateEntityOptions,
  CustomInterfaceType,
  Deletable,
  DeletableOnlyEntityType,
  DeviceInterfaceType,
  DeviceProfile,
  DeviceResponses,
  DnsServerRecord,
  DslEntity,
  DslIspProfileField,
  DslIspProfileModel,
  DslLink,
  DsliteEntity,
  EntityClassReplacement,
  EntityCore,
  EntityDto,
  EntityModel,
  EntityModelOptions,
  EntityRegistry,
  EntityResolver,
  EntityStatus,
  EntityStatusInfo,
  EntityStatusKind,
  EntityStatusRegistry,
  EntityTypeInfo,
  EntityTypePart,
  EnumField,
  ExtendedMobile,
  FastEthernetEntity,
  FieldOptions,
  FieldRequirement,
  // @ts-expect-error internal; core owns its own GenericObject
  GenericObject,
  GigabitEthernetEntity,
  Igmp,
  Include,
  IndestructibleEntityType,
  InterfaceCollection,
  InterfaceCollectionOptions,
  InterfaceEntity,
  InterfaceEntityType,
  InterfaceIpoeConfiguration,
  InterfaceIpoeReadConfiguration,
  InterfaceIpvcConfiguration,
  InterfaceIpvcReadConfiguration,
  InterfaceIsegConfiguration,
  InterfaceIsegReadConfiguration,
  InterfaceRead,
  InterfaceReadBatch,
  InterfaceReadResult,
  InterfaceRrdAttribute,
  InterfaceStat,
  InterfaceStatusDetails,
  InterfaceTarget,
  InterfaceTrait,
  InterfaceTypeRegistry,
  InterlayerCreation,
  InterlayerDeletable,
  InterlayerEntityType,
  InterlayerName,
  IpGlobalField,
  IpGlobalModel,
  IpRemoteField,
  IpoeEntity,
  IpoeField,
  IpoeListItem,
  Ipv4,
  Ipv4AddressField,
  Ipv6,
  Ipv6AddressField,
  Ipv6AddressValue,
  Ipv6NameServerField,
  Ipv6NameServerItem,
  Ipv6NameServerValue,
  Ipv6PrefixField,
  Ipv6PrefixValue,
  IpvcDeletable,
  IpvcEntity,
  IpvcField,
  IpvcListItem,
  IpvcModel,
  IpvcRolesField,
  IsegField,
  IsegModel,
  Isp,
  KeyMismatches,
  KeyOf,
  L2tpEntity,
  LayerDetailsItem,
  LayerName,
  LayerProcessor,
  LayerProcessorConf,
  LayerStatus,
  ListenPortField,
  Mac,
  MacAddress,
  MacAddressField,
  MaptEntity,
  MinimalIpoeModel,
  Mobile,
  MobilePdp,
  ModelContext,
  ModelLogger,
  ModelPlugin,
  NetworkIpoeModel,
  NetworkIpoeRole,
  NetworkRole,
  NumberField,
  ObjectListField,
  OpmodeField,
  OpmodeModel,
  PortEntity,
  PortLink,
  PortMedium,
  PortPhy,
  PortSfp,
  PppoeEntity,
  PptpEntity,
  ProcessLayerArgument,
  PvcEntity,
  RciListType,
  RciQuery,
  ReadableField,
  RegisteredCreatableEntityType,
  RoleItem,
  RoleListField,
  Roles,
  SecurityLevel,
  SecurityLevelField,
  SegmentEntity,
  SfpDdmi,
  SfpModule,
  SimCardState,
  SimMobile,
  SnapshotQuery,
  SnapshotQueryGroup,
  SnapshotQueryKey,
  SnapshotResults,
  StandbyConfiguration,
  StandbyField,
  StatusProcessor,
  StatusType,
  StringField,
  // @ts-expect-error internal
  StringMap,
  UsbLteEntity,
  UsbModemEntity,
  UsbQmiEntity,
  // @ts-expect-error internal
  Values,
  VlanEntity,
  Wifi,
  WifiBand,
  WifiEncryption,
  WifiEncryptionConfiguration,
  WifiMasterEntity,
  WifiStationEntity,
  Wireguard,
  WireguardAllowedAddress,
  WireguardEntity,
  WireguardNewPeer,
  WireguardPeer,
  WireguardPeerChanges,
  With,
  WrappedStringField,
  WritableField,
  XGigabitEthernetEntity,
  YotaEntity,
} from './index';

declare const WireguardEntityClass: typeof import('./index').WireguardEntity;

export type PublicTypes = [
  AccessPointEntity,
  AddressConfigModel,
  AdjustMssField,
  ApnField,
  ApnModel,
  AssertNever<KeyMismatches<InterfaceEntityType>>,
  AuthField,
  AuthModel,
  AuthType,
  BaseField<unknown>,
  BooleanField,
  BridgeEntity,
  Capability,
  CapabilityClass,
  CdcEthernetEntity,
  CellularStandard,
  ChannelField,
  ClatEntity,
  CommonEntity,
  CompositeField<object>,
  ConnectField,
  CreateEntityOptions,
  Creatable,
  CreatableEntityType,
  CoreEntityStatus,
  CoreEntityType,
  CoreInterfaceType,
  CustomInterfaceType,
  Deletable,
  DeletableOnlyEntityType,
  DeviceResponses,
  DslEntity,
  DslIspProfileField,
  DslIspProfileModel,
  DslLink,
  DsliteEntity,
  EntityCore,
  EntityClassReplacement,
  EntityDto,
  EntityModel,
  EntityModelOptions,
  EntityRegistry,
  EntityResolver,
  EntityStatus,
  EntityStatusRegistry,
  EntityStatusInfo,
  EntityStatusKind,
  EntityTypeInfo,
  EntityTypePart,
  EnumField<unknown>,
  ExtendedMobile,
  FastEthernetEntity,
  FieldOptions<unknown>,
  FieldRequirement,
  GigabitEthernetEntity,
  IndestructibleEntityType,
  Igmp,
  Include,
  InterfaceCollection,
  InterfaceCollectionOptions,
  InterfaceEntity,
  InterfaceEntityType,
  InterfaceTypeRegistry,
  InterfaceIpoeConfiguration,
  InterfaceIpoeReadConfiguration,
  InterfaceIpvcConfiguration,
  InterfaceIpvcReadConfiguration,
  InterfaceIsegConfiguration,
  InterfaceIsegReadConfiguration,
  InterfaceRead<InterfaceTarget, unknown>,
  InterfaceReadBatch<unknown>,
  InterfaceReadResult<unknown>,
  InterfaceTarget,
  InterfaceRrdAttribute,
  InterfaceStat,
  InterfaceStatusDetails,
  PortPhy,
  InterlayerCreation<unknown>,
  InterlayerDeletable,
  InterlayerEntityType,
  IpGlobalField,
  IpGlobalModel,
  IpRemoteField,
  IpoeEntity,
  IpoeField,
  Ipv4,
  Ipv4AddressField,
  Ipv6,
  Ipv6AddressField,
  Ipv6AddressValue,
  Ipv6NameServerField,
  Ipv6NameServerItem,
  Ipv6NameServerValue,
  Ipv6PrefixField,
  Ipv6PrefixValue,
  IpvcDeletable,
  IpvcEntity,
  IpvcField,
  IpvcModel,
  IpvcRolesField,
  IsegField,
  IsegModel,
  Isp,
  KeyOf<Ipv4>,
  L2tpEntity,
  LayerProcessor,
  LayerProcessorConf,
  Mac,
  MacAddress,
  MacAddressField,
  MaptEntity,
  MinimalIpoeModel,
  Mobile,
  MobilePdp,
  NumberField,
  ModelContext,
  ModelLogger,
  ModelPlugin,
  LayerDetailsItem,
  DnsServerRecord,
  DeviceInterfaceType,
  InterlayerName,
  LayerName,
  LayerStatus,
  ListenPortField,
  NetworkRole,
  IpoeListItem,
  IpvcListItem,
  InterfaceTrait,
  NetworkIpoeModel,
  NetworkIpoeRole,
  ObjectListField<unknown>,
  OpmodeField,
  OpmodeModel,
  PppoeEntity,
  PptpEntity,
  PortEntity,
  PortLink,
  PortMedium,
  PortSfp,
  PvcEntity,
  ProcessLayerArgument,
  ReadableField<unknown>,
  RciListType<unknown>,
  RciQuery,
  RegisteredCreatableEntityType,
  RoleItem,
  RoleListField,
  Roles,
  DeviceProfile,
  SecurityLevel,
  SecurityLevelField,
  SfpDdmi,
  SfpModule,
  SegmentEntity,
  SimCardState,
  SimMobile,
  StandbyConfiguration,
  StandbyField,
  StatusProcessor,
  StatusType,
  SnapshotQuery,
  SnapshotQueryGroup,
  SnapshotQueryKey,
  SnapshotResults,
  StringField,
  UsbLteEntity,
  UsbModemEntity,
  UsbQmiEntity,
  VlanEntity,
  Wifi,
  WifiBand,
  WifiEncryption,
  WifiEncryptionConfiguration,
  WifiMasterEntity,
  WifiStationEntity,
  Wireguard,
  WireguardAllowedAddress,
  WireguardEntity,
  WireguardNewPeer,
  WireguardPeer,
  WireguardPeerChanges,
  With<typeof Ipv4>,
  WrappedStringField,
  WritableField<unknown>,
  XGigabitEthernetEntity,
  YotaEntity,
];

export type InternalTypes = [Constructable, GenericObject, StringMap, Values<{key: 'internal'}>];

expectTypeOf<InterfaceEntity['ctx']>().toEqualTypeOf<ModelContext>();
expectTypeOf<CommonEntity['isp']>().toEqualTypeOf<Isp | undefined>();
expectTypeOf<WireguardEntity['isp']>().toEqualTypeOf<Isp | undefined>();
expectTypeOf<Wireguard['listenPort']>().toEqualTypeOf<ListenPortField>();
expectTypeOf<Mac['address']>().toEqualTypeOf<MacAddressField>();
expectTypeOf<AssertNever<Extract<keyof Mac, 'getCurrentMac'>>>().toEqualTypeOf<never>();
expectTypeOf<MacAddressField['readConfig']>().toEqualTypeOf<() => MacAddress>();
expectTypeOf<Parameters<MacAddressField['writeConfig']>[0]>().toEqualTypeOf<MacAddress>();
expectTypeOf<DslLink['getParentDslEntity']>().toEqualTypeOf<() => DslEntity | null>();
expectTypeOf<DslLink['getInetIpvc']>().toEqualTypeOf<() => IpvcEntity | DslEntity | null>();
expectTypeOf<SegmentEntity['iseg']['getBoundVlanId']>().toEqualTypeOf<() => number | null>();
expectTypeOf<Wireguard['peers']>().toEqualTypeOf<readonly WireguardPeer[]>();
expectTypeOf<WireguardPeer['publicKey']>().toEqualTypeOf<string>();
expectTypeOf<WireguardPeer['description']>().toEqualTypeOf<StringField>();
expectTypeOf<Wireguard['getCurrentPublicKey']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Wireguard['getCurrentListenPort']>().toEqualTypeOf<() => number | null>();
expectTypeOf<Wireguard['makeAddPeerQueries']>().toEqualTypeOf<(peer: WireguardNewPeer) => RciQuery[]>();
expectTypeOf<Wireguard['makePrivateKeyQueries']>().toEqualTypeOf<(options?: {privateKey?: string}) => RciQuery[]>();
expectTypeOf<WireguardPeer['makeChangeQueries']>().toEqualTypeOf<(changes: WireguardPeerChanges) => RciQuery[]>();
expectTypeOf<WireguardPeer['makeDeletionQueries']>().toEqualTypeOf<() => RciQuery[]>();
expectTypeOf<WireguardPeer['endpoint']>().toEqualTypeOf<WrappedStringField>();
expectTypeOf<WireguardPeer['keepalive']>().toEqualTypeOf<NumberField>();
expectTypeOf<WireguardPeer['allowedAddresses']>().toEqualTypeOf<ObjectListField<WireguardAllowedAddress, string>>();
expectTypeOf<WireguardNewPeer['publicKey']>().toEqualTypeOf<string>();
expectTypeOf<WireguardNewPeer['allowedAddresses']>().toEqualTypeOf<WireguardAllowedAddress[] | undefined>();
expectTypeOf<WireguardPeerChanges['sharedKey']>().toEqualTypeOf<string | null | undefined>();
expectTypeOf<WireguardPeerChanges['keepalive']>().toEqualTypeOf<number | undefined>();

declare const wireguardPeer: WireguardPeer;
declare const vpnWireguard: Wireguard;
wireguardPeer.makeChangeQueries({description: 'Laptop', sharedKey: null});
// @ts-expect-error the keepalive is a number of seconds
wireguardPeer.makeChangeQueries({keepalive: '25'});
// @ts-expect-error only the shared key is cleared with null
wireguardPeer.makeChangeQueries({endpoint: null});
// @ts-expect-error a new peer needs its public key
vpnWireguard.makeAddPeerQueries({description: 'Laptop'});

const readWireguardExample = (collection: InterfaceCollection): void => {
  const vpn = collection.get('Wireguard0');

  if (vpn instanceof WireguardEntityClass) {
    for (const peer of vpn.wireguard.peers) {
      const label = peer.getCurrentDescription() ?? peer.description.readConfig();

      console.log(label, peer.isOnline(), peer.getCurrentRxBytes(), peer.getCurrentTxBytes());
    }
  }
};

void readWireguardExample;

const validMacAddressForms: MacAddress[] = [{mac: '02:00:00:00:00:11'}, {factory: {lan: true}}, {}];

void validMacAddressForms;

// @ts-expect-error a saved MAC address has one form at a time
const conflictingMacAddress: MacAddress = {mac: '02:00:00:00:00:11', factory: {lan: true}};

void conflictingMacAddress;

expectTypeOf<EntityCore['type']>().toEqualTypeOf<DeviceInterfaceType | (string & {})>();
expectTypeOf<EntityTypeInfo['parts']>().toEqualTypeOf<Array<EntityTypePart | (string & {})>>();
expectTypeOf<EntityStatus>().toEqualTypeOf<CoreEntityStatus>();
expectTypeOf<DeviceInterfaceType>().toEqualTypeOf<CoreInterfaceType>();
expectTypeOf<InterfaceEntityType>().toEqualTypeOf<CoreEntityType>();
expectTypeOf<ModelPlugin['replace']>().toEqualTypeOf<EntityClassReplacement[] | undefined>();
expectTypeOf<ReturnType<typeof import('./index').replaceEntityClass>>().toEqualTypeOf<EntityClassReplacement>();
expectTypeOf<InterfaceEntity['hasTrait']>().toEqualTypeOf<(trait: InterfaceTrait) => boolean>();
expectTypeOf<InterfaceEntity['getCurrentGroup']>().toEqualTypeOf<() => string | null>();
expectTypeOf<InterfaceEntity['getCurrentUptime']>().toEqualTypeOf<() => number | null>();
expectTypeOf<InterfaceEntity['getCurrentMac']>().toEqualTypeOf<() => string | null>();
expectTypeOf<InterfaceEntity['getCurrentUsedBy']>().toEqualTypeOf<() => string[]>();
expectTypeOf<Ipv4['getCurrentAddress']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Ipv4['getCurrentMask']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Ipv4['getCurrentSubnet']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Ipv4['getCurrentPrefixLength']>().toEqualTypeOf<() => number | null>();
expectTypeOf<Ipv4['getConflictEntity']>().toEqualTypeOf<() => With<typeof Ipv4> | null>();
expectTypeOf<Isp['getCurrentPriority']>().toEqualTypeOf<() => number | null>();
expectTypeOf<Mobile['getCurrentImei']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Mobile['getCurrentModemName']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Mobile['getCurrentStandard']>().toEqualTypeOf<() => CellularStandard | null>();
expectTypeOf<Mobile['getCurrentApn']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Mobile['getCurrentOperatorName']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Mobile['getCurrentSignalLevel']>().toEqualTypeOf<() => number | null>();
expectTypeOf<ExtendedMobile['getCurrentSimState']>().toEqualTypeOf<() => SimCardState | null>();
expectTypeOf<ExtendedMobile['getCurrentPinAttempts']>().toEqualTypeOf<() => number | null>();
expectTypeOf<ExtendedMobile['getCurrentPhone']>().toEqualTypeOf<() => string | null>();
expectTypeOf<ExtendedMobile['makeSetPinCodeQueries']>().toEqualTypeOf<(pin: string) => RciQuery[]>();
expectTypeOf<Mobile['makeUsbPowerCycleQueries']>().toEqualTypeOf<(pause: number) => RciQuery[]>();
expectTypeOf<UsbLteEntity['roaming']>().toEqualTypeOf<BooleanField>();
expectTypeOf<DslEntity['getCurrentOpmode']>().toEqualTypeOf<() => string | null>();
expectTypeOf<ClatEntity['getCurrentSource']>().toEqualTypeOf<() => string | null>();
expectTypeOf<ClatEntity['getCurrentDestination']>().toEqualTypeOf<() => string | null>();
expectTypeOf<YotaEntity['getCurrentWebAddress']>().toEqualTypeOf<() => string | null>();
expectTypeOf<Mobile['cellularMode']>().toEqualTypeOf<EnumField<CELLULAR_MODE>>();
expectTypeOf<PortEntity['getCurrentLink']>().toEqualTypeOf<() => PortLink>();
expectTypeOf<PortEntity['getCurrentMedium']>().toEqualTypeOf<() => PortMedium>();
expectTypeOf<PortEntity['getCurrentSfp']>().toEqualTypeOf<() => PortSfp | null>();
expectTypeOf<PortSfp['module']>().toEqualTypeOf<SfpModule | null>();
expectTypeOf<SfpModule['ddmi']>().toEqualTypeOf<SfpDdmi | null>();
expectTypeOf<SnapshotQuery['key']>().toEqualTypeOf<SnapshotQueryKey>();

declare const accessPoint: AccessPointEntity;
expectTypeOf<WifiEncryptionConfiguration['enable']>().toEqualTypeOf<boolean | null | undefined>();
expectTypeOf<WifiEncryptionConfiguration['key']>().toEqualTypeOf<
  Array<{hex: string; id: number; default?: boolean; no?: boolean}> | null | undefined
>();
// @ts-expect-error writing the whole encryption setting requires enable
accessPoint.wifi.encryption.writeConfig({wpa3: true});
// @ts-expect-error readConfig() may leave enable out
accessPoint.wifi.encryption.writeConfig(accessPoint.wifi.encryption.readConfig());
accessPoint.wifi.encryption.writeConfig({enable: true, wpa3: true});

// @ts-expect-error WEP key writes require a hex value
const incompleteWepConfiguration: WifiEncryptionConfiguration = {key: [{id: 1}]};

void incompleteWepConfiguration;
// @ts-expect-error WEP keys are accepted only with the WEP mode
accessPoint.wifi.makeEncryptionModeQueries({mode: 'wpa2', wepKey: 'synthetic-wep'});
expectTypeOf<SnapshotQuery['group']>().toEqualTypeOf<SnapshotQueryGroup>();
expectTypeOf<SnapshotQuery['path']>().toEqualTypeOf<
  'show.interface' | 'show.sc.interface' | 'show.sc.interface.ipoe' | 'show.sc.interface.ipvc'
>();
expectTypeOf<SnapshotResults>().toEqualTypeOf<
  Readonly<Partial<Record<SnapshotQueryKey, Record<string, unknown>>>>
>();
expectTypeOf<InterfaceRead<InterfaceTarget, InterfaceStat, 'show.interface.stat'>['query']>().toEqualTypeOf<
  (target: InterfaceTarget) => RciQuery<'show.interface.stat'>
>();
expectTypeOf<InterfaceRead<InterfaceTarget, InterfaceStat, 'show.interface.stat'>['parse']>().toEqualTypeOf<
  (reply: unknown, target: InterfaceTarget) => InterfaceStat | null
>();
expectTypeOf<InterfaceReadResult<InterfaceStat>>().toEqualTypeOf<
  | {readonly value: InterfaceStat; readonly problem: null}
  | {
    readonly value: null;
    readonly problem: 'no-reply' | 'device-error' | 'unrecognized';
    readonly reply: unknown;
  }
>();
expectTypeOf<InterfaceReadBatch<InterfaceStat, 'show.interface.stat'>['queries']>().toEqualTypeOf<
  RciQuery<'show.interface.stat'>[]
>();
expectTypeOf<typeof import('./index').interfaceStat>().toEqualTypeOf<
  InterfaceRead<InterfaceTarget, InterfaceStat, 'show.interface.stat'>
>();
expectTypeOf<typeof import('./index').portPhy>().toEqualTypeOf<
  InterfaceRead<PortEntity, PortPhy, 'show.interface.ethernet.capabilities'>
>();
expectTypeOf<Parameters<typeof import('./index').interfaceRrd>>().toEqualTypeOf<
  [attribute: InterfaceRrdAttribute, detail?: number]
>();
expectTypeOf<ReturnType<typeof import('./index').interfaceRrd>>().toEqualTypeOf<
  InterfaceRead<InterfaceTarget, Readonly<Record<string, unknown>>, 'show.interface.rrd'>
>();
expectTypeOf<Parameters<typeof import('./index').snapshotQueries>>().toEqualTypeOf<[DeviceProfile]>();
expectTypeOf<ReturnType<typeof import('./index').snapshotQueries>>().toEqualTypeOf<SnapshotQuery[]>();
expectTypeOf<ReturnType<typeof import('./index').fromResults>>().toEqualTypeOf<DeviceResponses>();
expectTypeOf<DeviceProfile>().toEqualTypeOf<{
  mode: string;
  components: Record<string, boolean>;
  features: Record<string, boolean>;
}>();
type IsegReadConfigurationShape = InterfaceIsegReadConfiguration extends
  InterfaceIsegConfiguration & {'free-port': string; 'busy-vlan': string} ? true : false;
expectTypeOf<IsegReadConfigurationShape>().toEqualTypeOf<true>();
expectTypeOf<keyof ModelContext>().toEqualTypeOf<
  'logger' | 'hasFeature' | 'isComponentInstalled' | 'isInRouterMode' | 'isDslDevice' | 'getParentDslInterface'
>();
expectTypeOf<AuthModel>().toEqualTypeOf<{types: AuthType[]; identity: string; password: string}>();

declare const compositeAuth: CompositeField<AuthModel>;

const compositeAuthWriteConfig = compositeAuth.writeConfig.bind(compositeAuth);
const compositeAuthPatchConfig = compositeAuth.patchConfig.bind(compositeAuth);

expectTypeOf(compositeAuthWriteConfig).parameter(0)
  .toEqualTypeOf<AuthModel>();
expectTypeOf(compositeAuthPatchConfig).parameter(0)
  .toEqualTypeOf<Partial<AuthModel>>();

declare const writableAuth: WritableField<AuthModel>;
// @ts-expect-error query construction stays protected on concrete fields
void writableAuth.getValueChangingQuery;

declare const baseStringField: BaseField<string>;
// @ts-expect-error query construction stays protected on BaseField
void baseStringField.getValueChangingQuery;

declare const api: typeof import('./index');
declare const PppoeEntityConstructor: typeof import('./index').PppoeEntity;
declare const PptpEntityConstructor: typeof import('./index').PptpEntity;
declare const VlanEntityConstructor: typeof import('./index').VlanEntity;
declare const port: PortEntity;
declare const vlan: VlanEntity;
declare const collection: InterfaceCollection;

expectTypeOf<InterfaceEntity['securityLevel']>().toEqualTypeOf<SecurityLevelField>();
expectTypeOf<SecurityLevelField['readConfig']>().toEqualTypeOf<() => SecurityLevel | null>();
expectTypeOf<Parameters<SecurityLevelField['writeConfig']>[0]>().toEqualTypeOf<SecurityLevel>();
expectTypeOf<SecurityLevel>().toEqualTypeOf<'public' | 'protected' | 'private'>();
port.securityLevel.writeConfig('private');
// @ts-expect-error the level is one of three words
port.securityLevel.writeConfig('secret');
// @ts-expect-error readConfig() is null when no level is saved
port.securityLevel.writeConfig(port.securityLevel.readConfig());

expectTypeOf<WireguardEntity['lifecycle']>().toEqualTypeOf<Creatable>();
expectTypeOf<Extract<DeletableOnlyEntityType, {wireguard: unknown}>>().toEqualTypeOf<never>();
expectTypeOf<Extract<CreatableEntityType, {wireguard: unknown}>>().toEqualTypeOf<WireguardEntity>();
expectTypeOf(collection.create(WireguardEntityClass)).toEqualTypeOf<WireguardEntity>();

class AppVlanEntity extends VlanEntityConstructor {
  public readonly appVlanOnly = true;
}

const appVlanReplacement = api.replaceEntityClass(VlanEntityConstructor, AppVlanEntity);

void appVlanReplacement;

// @ts-expect-error PppoeEntity does not have the same instance shape as PptpEntity
api.replaceEntityClass(PptpEntityConstructor, PppoeEntityConstructor);

// @ts-expect-error VlanEntity does not have the same instance shape as AppVlanEntity
api.replaceEntityClass(AppVlanEntity, VlanEntityConstructor);

api.portPhy.query(port);
// @ts-expect-error portPhy only accepts a PortEntity, not a name-only target
api.portPhy.query({name: 'GigabitEthernet0/3'});
// @ts-expect-error portPhy only accepts a PortEntity, not another interface entity
api.portPhy.query(vlan);
// @ts-expect-error the collection may include non-port entities
api.readBatch(api.portPhy, collection.deviceEntities);

const ports = collection.deviceEntities.filter((entity) => entity instanceof api.PortEntity);

api.readBatch(api.portPhy, ports);

declare const traitResponses: DeviceResponses;
declare const traitRuntime: DeviceProfile;

const traitModel = api.createEntityModel({runtime: () => traitRuntime});
const fullTraitCollection = traitModel.fromResponses(traitResponses);
const hasIpv6Trait = fullTraitCollection.get('GigabitEthernet0')?.hasTrait('Ip6') ?? false;
const wifiTraitCollection = traitModel.fromResponses(traitResponses, {trait: 'Wifi'});

expectTypeOf(hasIpv6Trait).toEqualTypeOf<boolean>();
expectTypeOf(wifiTraitCollection).toEqualTypeOf<InterfaceCollection>();
