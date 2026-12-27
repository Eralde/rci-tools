import {
  CUSTOM_INTERFACE_TYPE,
  type EntityTypeInfo,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileExtendedEntity} from './_mobile-extended.entity';

export class UsbLteEntity extends MobileExtendedEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.UsbLte;

  public override getTypeInfo(): EntityTypeInfo {
    if (this.mobile.isInternalModem()) {
      return {parts: [CUSTOM_INTERFACE_TYPE.INTERNAL_LTE_MODEM]};
    }

    return super.getTypeInfo();
  }
}

export const isUsbLteEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is UsbLteEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.UsbLte;
};
