import * as _ from 'lodash-es';
import {Igmp, Ipv4, Ipv6, Isp, Roles, Wifi} from '../../capabilities';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {BooleanField, MacAddressField, StringField} from '../../fields';
import type {
  EntityDto,
  InterfaceEntityType,
} from '../../entity-model.types';
import {WIFI_MASTER_ID} from '../../entity-model.constants';
import {WifiProcessor} from '../../entity-status';
import {WIFI_BAND, type WifiBand} from '../../rci';
import {InterfaceEntity} from '../interface.entity';

export class WifiStationEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly isp = this.use(new Isp(this, {ip: this.ip}));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly mac = new MacAddressField(this);
  public readonly wifi = this.use(new Wifi(this));
  public readonly bssid = new StringField(this, 'mac.bssid');
  public readonly backhaul = new BooleanField(this, 'backhaul');
  public readonly band: WifiBand = this.name.startsWith(WIFI_MASTER_ID) ? WIFI_BAND.BAND_2_GHZ : WIFI_BAND.BAND_5_GHZ;

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WifiProcessor);
  }

  public getCurrentSsid(): string | null {
    const ssid = this.dto.show?.['ssid'];

    return typeof ssid === 'string' && ssid !== '' ? ssid : null;
  }
}

export const isWifiStationEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is WifiStationEntity => {
  return entity instanceof WifiStationEntity;
};
