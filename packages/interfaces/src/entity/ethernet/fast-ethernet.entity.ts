import {DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import {EthernetSwitchEntity} from './_ethernet-switch.entity';

// This class represents a 100M Ethernet switch interface
export class FastEthernetEntity extends EthernetSwitchEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.FastEthernet;
}
