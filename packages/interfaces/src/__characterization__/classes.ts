import {CommonEntity} from '../entity/common.entity';
import {BridgeEntity} from '../entity/bridge.entity';
import {DslEntity, IpvcEntity, PvcEntity} from '../entity/dsl';
import {GigabitEthernetEntity, IpoeEntity, VlanEntity, XGigabitEthernetEntity} from '../entity/ethernet';
import {ClatEntity, DsliteEntity, MaptEntity} from '../entity/ip46';
import {CdcEthernetEntity, UsbLteEntity, UsbModemEntity, UsbQmiEntity, YotaEntity} from '../entity/mobile';
import {PortEntity} from '../entity/port.entity';
import {SegmentEntity} from '../entity/segment';
import {L2tpEntity, PppoeEntity, PptpEntity} from '../entity/tunnel';
import {AccessPointEntity, WifiMasterEntity, WifiStationEntity} from '../entity/wifi';

export const CONCRETE_CLASSES: Array<abstract new (...args: any[]) => object> = [
  DslEntity,
  IpvcEntity,
  PvcEntity,
  CdcEthernetEntity,
  YotaEntity,
  UsbModemEntity,
  UsbLteEntity,
  UsbQmiEntity,
  XGigabitEthernetEntity,
  GigabitEthernetEntity,
  CommonEntity,
  PortEntity,
  WifiMasterEntity,
  AccessPointEntity,
  WifiStationEntity,
  PppoeEntity,
  PptpEntity,
  L2tpEntity,
  BridgeEntity,
  VlanEntity,
  MaptEntity,
  DsliteEntity,
  ClatEntity,
  IpoeEntity,
  SegmentEntity,
];
