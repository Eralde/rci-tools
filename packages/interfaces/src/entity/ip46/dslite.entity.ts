import * as _ from 'lodash-es';
import {StringField} from '../../fields';
import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {Ip46Entity} from './_ip46.entity';
import {InterfaceEntity} from '../interface.entity';

export class DsliteEntity extends Ip46Entity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.DsLite;

  public readonly destination = new StringField(this, 'tunnel.destination');

  public getCurrentSource(): string {
    return String(_.get(this.dto.show, 'tunnel-local-source', ''));
  }

  public getCurrentDestination(): string {
    return String(_.get(this.dto.show, 'tunnel-remote-destination', ''));
  }
}

export const isDsliteEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is DsliteEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.DsLite;
};
