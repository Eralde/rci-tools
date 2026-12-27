import {
  type EntityDto,
  type InterfaceCollection,
  InterfaceEntity,
  Ipv4,
  Isp,
  type ModelContext,
  Roles,
} from '@rci-tools/interfaces';
import {Mws} from './mws.capability';
import {MwsProcessor} from './mws.processor';

export class MwsMobileEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = 'MwsMobile';
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 = this.use(new Ipv4(this));
  public readonly isp: Isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly mws: Mws = this.use(new Mws(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(MwsProcessor);
  }
}
