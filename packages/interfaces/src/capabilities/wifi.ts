import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {KNOWN_FEATURE} from '../context';
import {BooleanField, StringField, WrappedStringField} from '../fields';
import {WIFI_BAND, WIFI_ENCRYPTION, type WifiBand, type WifiEncryption, WifiEncryptionHelper} from '../rci';
import {Capability} from '../capability';
import {WIFI_MASTER_ID} from '../entity-model.constants';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import type {WifiMasterEntity} from '../entity/wifi';
import {makeConfigurationQueries} from '../helpers/query.helper';

export interface WepKey {
  hex: string;
  id: number;
  default?: boolean;
}
export type WepKeys = Record<number, WepKey>;

export class Wifi extends Capability<'wifi'> {
  public static readonly key = 'wifi';
  protected readonly entity: InterfaceEntity;
  public readonly ssid: StringField;
  public readonly psk: WrappedStringField;
  public readonly wps: BooleanField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.ssid = new StringField(entity, 'ssid');
    this.psk = new WrappedStringField(entity, 'authentication.wpa-psk', 'psk');
    this.wps = new BooleanField(entity, 'wps');
  }

  public band(): WifiBand {
    return String(showData(this.entity.dto)?.id ?? '').startsWith(WIFI_MASTER_ID)
      ? WIFI_BAND.BAND_2_GHZ
      : WIFI_BAND.BAND_5_GHZ;
  }

  public encryption(enterpriseOptionsAvailable: boolean = false): WifiEncryption {
    return WifiEncryptionHelper.getEncryptionFromConfiguration(this.entity.dto.sc, enterpriseOptionsAvailable);
  }

  public getEncryptionQueries(encryption: WifiEncryption, passkey: string): RciQuery[] {
    const encryptionConfiguration = WifiEncryptionHelper.getEncryptionConfiguration({
      encryptionProtocol: encryption,
      passkey,
      defaultKeyIdx: 1,
      supportsWpa3: this.entity.ctx.hasFeature(KNOWN_FEATURE.WPA3),
    });

    return makeConfigurationQueries(this.entity.name, encryptionConfiguration);
  }

  public defaultWepKey(): number {
    const defaultWepKey = _.find(this.wepKeys(), 'default');

    return defaultWepKey?.id ?? 1;
  }

  public wepKeys(): WepKeys {
    const encryption = this.entity.dto.sc['encryption'] as {key?: WepKey[] | null} | null | undefined;

    return _.keyBy(encryption?.key ?? [], 'id');
  }

  public passkeyToShow(): string {
    switch (this.encryption()) {
      case WIFI_ENCRYPTION.WEP: {
        return this.wepKeys()[this.defaultWepKey()]?.hex ?? '';
      }
      case WIFI_ENCRYPTION.WPA:
      case WIFI_ENCRYPTION.WPA2:
      case WIFI_ENCRYPTION.WPA3:
      case WIFI_ENCRYPTION.WPA_WPA2:
      case WIFI_ENCRYPTION.WPA2_WPA3:
        return this.psk.readConfig();
      case WIFI_ENCRYPTION.NONE:
      case WIFI_ENCRYPTION.OWE:
      default:
        return '';
    }
  }

  public getMasterEntity(): WifiMasterEntity {
    return this.entity.deviceEntities.find((item) => this.entity.name.startsWith(`${item.name}/`)) as WifiMasterEntity;
  }
}
