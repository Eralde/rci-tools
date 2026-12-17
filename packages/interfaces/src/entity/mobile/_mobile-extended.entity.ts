import * as _ from 'lodash-es';
import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {Creatable} from '../../capabilities/lifecycle';
import {ExtendedMobile} from '../../capabilities/mobile';
import {Roles} from '../../capabilities/roles';
import type {EntityDto, EntityLabelData} from '../../entity-model.types';
import {AuthField, BooleanField, EnumField, WrappedStringField} from '../../fields';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {MobileProcessor, UsbProcessor} from '../../entity-status';
import {MOBILE_PDP, type MobilePdp} from '../../rci';
import {InterfaceEntity} from '../interface.entity';

export abstract class MobileExtendedEntity extends InterfaceEntity {
  public readonly auth = new AuthField(this);
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mobile = this.use(new ExtendedMobile(this, {auth: this.auth}));
  public readonly isRoamingEnabled = new BooleanField(this, 'mobile.roaming');
  public readonly plmn = new WrappedStringField(this, 'mobile.operator', 'plmn');
  public readonly mobilePdp = new EnumField<MobilePdp>(this, MOBILE_PDP.IPV4, 'mobile.pdp');

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(MobileProcessor);
    this.plugProcessor(UsbProcessor);
  }

  public isInternalModem(): boolean {
    return Boolean(_.get(this.dto, 'show.embedded'));
  }

  public override getLabelData(): EntityLabelData {
    if (this.isInternalModem() && this.description.readConfig() === this.ctx.INTERNAL_LTE_DESCRIPTION) {
      return {labelL10n: 'interface-translation.LTE-ISP'};
    }

    return super.getLabelData();
  }
}
