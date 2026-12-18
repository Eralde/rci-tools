import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileCommonEntity} from './_mobile-common.entity';

export class CdcEthernetEntity extends MobileCommonEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.CdcEthernet;
}

export const isCdcEthernetEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is CdcEthernetEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.CdcEthernet;
};
