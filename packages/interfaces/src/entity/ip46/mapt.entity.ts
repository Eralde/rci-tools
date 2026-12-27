import {type InterfaceEntityType, DEVICE_INTERFACE_TYPE, showData} from '../../entity-model.types';
import {StringHelper} from '../../rci';
import {Ip46Entity} from './_ip46.entity';
import {InterfaceEntity} from '../interface.entity';

export class MaptEntity extends Ip46Entity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.MapT;

  public getCurrentSource(): string | null {
    return StringHelper.readCurrentText(showData(this.dto)?.['map-t']?.['ipv6-address']);
  }

  public getCurrentDestination(): string | null {
    return StringHelper.readCurrentText(showData(this.dto)?.['map-t']?.rules?.[0]?.dmr);
  }
}

export const isMaptEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is MaptEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.MapT;
};
