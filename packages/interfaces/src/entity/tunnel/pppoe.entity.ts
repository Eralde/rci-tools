import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {StringField} from '../../fields';
import {TunnelEntity} from './_tunnel.entity';
import type {InterfaceEntity} from '../interface.entity';

export class PppoeEntity extends TunnelEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.PPPoE;

  public readonly service = new StringField(this, 'pppoe.service');
}

export const isPppoeEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is PppoeEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.PPPoE;
};
