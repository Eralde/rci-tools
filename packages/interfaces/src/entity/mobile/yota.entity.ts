import {type InterfaceEntityType, NDM_INTERFACE_TYPE} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileCommonEntity} from './_mobile-common.entity';

export class YotaEntity extends MobileCommonEntity {
  public static readonly NDM_TYPE = NDM_INTERFACE_TYPE.Yota;
}

export const isYotaEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is YotaEntity => {
  return entity?.type === NDM_INTERFACE_TYPE.Yota;
};
