import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileCommonEntity} from './_mobile-common.entity';

export class YotaEntity extends MobileCommonEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Yota;
}

export const isYotaEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is YotaEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.Yota;
};
