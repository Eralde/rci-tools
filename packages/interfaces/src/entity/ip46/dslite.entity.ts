import {StringField} from '../../fields';
import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE, showData} from '../../entity-model.types';
import {StringHelper} from '../../rci';
import {Ip46Entity} from './_ip46.entity';
import {InterfaceEntity} from '../interface.entity';

export class DsliteEntity extends Ip46Entity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.DsLite;

  public readonly destination = new StringField(this, 'tunnel.destination');

  public getCurrentSource(): string | null {
    return StringHelper.readCurrentText(showData(this.dto)?.['tunnel-local-source']);
  }

  public getCurrentDestination(): string | null {
    return StringHelper.readCurrentText(showData(this.dto)?.['tunnel-remote-destination']);
  }
}

export const isDsliteEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is DsliteEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.DsLite;
};
