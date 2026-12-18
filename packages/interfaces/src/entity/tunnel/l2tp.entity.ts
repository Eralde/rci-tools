import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {TunnelEntity} from './_tunnel.entity';
import type {InterfaceEntity} from '../interface.entity';

export class L2tpEntity extends TunnelEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.L2TP;
}

export const isL2tpEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is L2tpEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.L2TP;
};
