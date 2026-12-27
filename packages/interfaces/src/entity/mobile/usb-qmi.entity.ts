import {
  CUSTOM_INTERFACE_TYPE,
  type EntityTypeInfo,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
} from '../../entity-model.types';
import type {InterfaceEntity} from '../interface.entity';
import {MobileExtendedEntity} from './_mobile-extended.entity';

export class UsbQmiEntity extends MobileExtendedEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.UsbQmi;

  public override getTypeInfo(): EntityTypeInfo {
    if (this.mobile.isInternalModem()) {
      return {parts: [CUSTOM_INTERFACE_TYPE.INTERNAL_QMI_MODEM]};
    }

    return super.getTypeInfo();
  }
}

export const isUsbQmiEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is UsbQmiEntity => {
  return entity?.type === DEVICE_INTERFACE_TYPE.UsbQmi;
};
