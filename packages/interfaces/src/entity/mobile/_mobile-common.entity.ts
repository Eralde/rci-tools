import * as _ from 'lodash-es';
import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Isp} from '../../capabilities/isp';
import {Creatable} from '../../capabilities/lifecycle';
import {Mobile} from '../../capabilities/mobile';
import {Roles} from '../../capabilities/roles';
import type {EntityDto} from '../../entity-model.types';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {MobileProcessor, UsbProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';

export abstract class MobileCommonEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly mobile = this.use(new Mobile(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(MobileProcessor);
    this.plugProcessor(UsbProcessor);
  }

  public getWebAddress(): string {
    const webAddress = this.dto.show?.['web-address'];

    return _.isString(webAddress) ? webAddress : '';
  }
}
