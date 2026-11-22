import {type InterfaceEntityType, NDM_INTERFACE_TYPE} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileCommonEntity} from './_mobile-common.entity';

export class CdcEthernetEntity extends MobileCommonEntity {
  public static readonly NDM_TYPE = NDM_INTERFACE_TYPE.CdcEthernet;
}

export const isCdcEthernetEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is CdcEthernetEntity => {
  return entity?.type === NDM_INTERFACE_TYPE.CdcEthernet;
};
