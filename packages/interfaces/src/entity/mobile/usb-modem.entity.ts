import * as _ from 'lodash-es';
import {Ipv4} from '../../capabilities/ipv4';
import {Isp} from '../../capabilities/isp';
import {Creatable} from '../../capabilities/lifecycle';
import {Mobile} from '../../capabilities/mobile';
import {Roles} from '../../capabilities/roles';
import {AuthField, ConnectField, ObjectListField, StringField} from '../../fields';
import {type EntityDto, type InterfaceEntityType, DEVICE_INTERFACE_TYPE} from '../../entity-model.types';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {MobileProcessor, PppProcessor, UsbProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';

export class UsbModemEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.UsbModem;
  public readonly auth = new AuthField(this);
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly mobile = this.use(new Mobile(this, {auth: this.auth}));
  public readonly connect = new ConnectField(this);
  public readonly phone = new StringField(this, 'modem.connect.phone');
  public readonly atCommands = new ObjectListField(
    this,
    (str) => ({string: str}),
    (obj) => String(_.get(obj, 'string', '')),
    'tty.init',
  );

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(MobileProcessor);
    this.plugProcessor(UsbProcessor);
    this.plugProcessor(PppProcessor);
  }
}

export const isUsbModemEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is UsbModemEntity => {
  return entity.type === DEVICE_INTERFACE_TYPE.UsbModem;
};
