import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Roles} from '../../capabilities/roles';
import {Wifi} from '../../capabilities/wifi';
import {KNOWN_FEATURE, type ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {BooleanField, MacAddressField, StringField} from '../../fields';
import {feature} from '../../fields/requirements';
import type {EntityDto, InterfaceEntityType} from '../../entity-model.types';
import {ENTITY_STATUS, type EntityStatusInfo, WifiProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';

export class AccessPointEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ip = this.use(new Ipv4(this, {unavailable: ['dns']}));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly wifi = this.use(new Wifi(this));
  public readonly follow = new StringField(this, 'follow.access-point');
  public readonly hideSsid = new BooleanField(this, 'hide-ssid');
  public readonly wmm = new BooleanField(this, 'wmm');
  public readonly rrm = new BooleanField(this, 'rrm');
  public readonly mlo = new BooleanField(this, 'mlo.enable', {requires: [feature(KNOWN_FEATURE.WIFI7)]});

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WifiProcessor);
  }

  public override getStatus(): EntityStatusInfo {
    const statusInfo = super.getStatus(true);

    if (statusInfo.status !== ENTITY_STATUS.WIFI_DFS_CHECK_IN_PROGRESS) { return statusInfo; }

    const wifiMaster = this.wifi.getMasterEntity();

    if (!wifiMaster) { return statusInfo; }

    return {...statusInfo, extraInfo: {remainingCheckDuration: wifiMaster.getRemainingDfsCheckDuration()}};
  }
}

export const isAccessPointEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is AccessPointEntity => {
  return entity instanceof AccessPointEntity;
};
