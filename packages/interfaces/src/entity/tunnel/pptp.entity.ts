import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {BooleanField} from '../../fields';
import {TunnelEntity} from './_tunnel.entity';
import type {InterfaceEntity} from '../interface.entity';

export class PptpEntity extends TunnelEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.PPTP;

  public readonly ccp = new BooleanField(this, 'ccp');
  public readonly mppe = new BooleanField(this, 'encryption.mppe');
}

export const isPptpEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is PptpEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.PPTP;
};
