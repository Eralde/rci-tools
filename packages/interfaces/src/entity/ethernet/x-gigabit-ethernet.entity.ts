import {DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {EthernetSwitchEntity} from './_ethernet-switch.entity';

// This class represents a 10G Ethernet switch interface
// eslint-disable-next-line @typescript-eslint/naming-convention
export class XGigabitEthernetEntity extends EthernetSwitchEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.XGigabitEthernet;
}
