import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE, showData} from '../../entity-model.types';
import {InterfaceEntity} from '../interface.entity';
import {Ip46Entity} from './_ip46.entity';

export class ClatEntity extends Ip46Entity implements Ip46Entity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Clat;

  public getCurrentSource(): string {
    return String(showData(this.dto)?.clat?.['ipv6-address'] ?? '');
  }

  public getCurrentDestination(): string {
    return String(showData(this.dto)?.clat?.['ipv6-remote-prefix'] ?? '');
  }
}

export const isClatEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is ClatEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.Clat;
};
