import * as _ from 'lodash-es';
import {Igmp} from '../../capabilities/igmp';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {Isp} from '../../capabilities/isp';
import {Roles} from '../../capabilities/roles';
import {Wifi} from '../../capabilities/wifi';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {BooleanField, MacAddressField, StringField} from '../../fields';
import type {
  EntityDto,
  EntityL10nData,
  EntityLabelData,
  EntityTypeInfo,
  InterfaceEntityType,
} from '../../entity-model.types';
import {WifiProcessor} from '../../entity-status';
import {type ModelTranslator, WIFI_BAND, type WifiBand, WifiEncryptionHelper} from '../../rci';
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

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WifiProcessor);
  }

  public getBand(): WifiBand {
    return this.name.startsWith(this.ctx.MASTER) ? WIFI_BAND.BAND_2_GHZ : WIFI_BAND.BAND_5_GHZ;
  }

  public getCurrentSsid(): string {
    return String(this.dto.show?.['ssid'] ?? '');
  }

  public override getLabelData(): EntityLabelData {
    const description = this.description.readConfig();
    const ssid = this.wifi.ssid.readConfig();

    return {
      label: description || ssid,
      typeLabel: 'interface-translation.WISP',
      l10nData: this.getAdditionalInfo(),
      suffixData: {ssid},
    };
  }

  public override getTypeInfo(): EntityTypeInfo {
    return {...super.getTypeInfo(), l10nData: this.getAdditionalInfo()};
  }

  protected getAdditionalInfo(): EntityL10nData {
    return {
      band: (language: string, translate: ModelTranslator) => {
        return WifiEncryptionHelper.getBandL10n(this.getBand(), language, translate);
      },
    };
  }
}

export const isWifiStationEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is WifiStationEntity => {
  return entity instanceof WifiStationEntity;
};
