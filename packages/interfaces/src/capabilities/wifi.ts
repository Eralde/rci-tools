import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {KNOWN_COMPONENT, KNOWN_FEATURE} from '../context';
import {BooleanField, StringField, WrappedStringField} from '../fields';
import {WifiEncryptionField} from '../fields/wifi/wifi-encryption.field';
import {
  type GenericObject,
  WIFI_BAND,
  WIFI_ENCRYPTION,
  type WifiBand,
  type WifiEncryption,
  WifiEncryptionHelper,
} from '../rci';
import {Capability} from '../capability';
import {WIFI_MASTER_ID} from '../entity-model.constants';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import type {WifiMasterEntity} from '../entity/wifi';
import {makeConfigurationQueries} from '../helpers/query.helper';

const isSavedWepKey = (item: unknown): item is {id: number} => {
  return _.isPlainObject(item) && typeof (item as Record<string, unknown>)['id'] === 'number';
};

export class Wifi extends Capability<'wifi'> {
  public static readonly key = 'wifi';
  protected readonly entity: InterfaceEntity;
  public readonly band: WifiBand;
  public readonly ssid: StringField;
  public readonly encryption: WifiEncryptionField;
  public readonly psk: WrappedStringField;
  public readonly wps: BooleanField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.band = String(showData(entity.dto)?.id ?? '').startsWith(WIFI_MASTER_ID)
      ? WIFI_BAND.BAND_2_GHZ
      : WIFI_BAND.BAND_5_GHZ;
    this.ssid = new StringField(entity, 'ssid');
    this.encryption = new WifiEncryptionField(entity);
    this.psk = new WrappedStringField(entity, 'authentication.wpa-psk', 'psk');
    this.wps = new BooleanField(entity, 'wps');
  }

  public getEncryptionMode(): WifiEncryption | null {
    return WifiEncryptionHelper.getEncryptionMode(
      this.entity.dto.sc,
      this.entity.ctx.isComponentInstalled(KNOWN_COMPONENT.WPA_EAP),
    );
  }

  public makeEncryptionModeQueries(
    target:
      | {mode: Exclude<WifiEncryption, typeof WIFI_ENCRYPTION.WEP>; psk?: string}
      | {mode: typeof WIFI_ENCRYPTION.WEP; wepKey?: string},
  ): RciQuery[] {
    const unsafeTarget = target as {mode: string; psk?: string | null; wepKey?: string | null};
    const {mode} = unsafeTarget;
    const psk = unsafeTarget.psk ?? undefined;
    const wepKey = unsafeTarget.wepKey ?? undefined;

    if (!WifiEncryptionHelper.isKnownMode(mode)) {
      this.entity.ctx.logger.warning(`${this.entity.name}: unknown Wi-Fi encryption mode; no queries returned`);

      return [];
    }

    const modeSettings = WifiEncryptionHelper.getModeSettings(mode);
    const savedPsk = this.psk.readConfig();
    const hasPsk = Boolean(savedPsk);
    const hasSavedPsk = _.has(this.entity.dto.sc, 'authentication.wpa-psk');
    const hasWepKey = WifiEncryptionHelper.hasWepKey(this.encryption.readConfig().key);

    if (!this.isEncryptionModeRequestValid(mode, psk, wepKey, hasPsk, hasWepKey)) {
      return [];
    }

    const modeChanged = this.getEncryptionMode() !== mode;
    const encryptionChanges = this.getModeEncryptionChanges(mode, modeChanged, wepKey);
    const queryData: GenericObject = {
      ...this.getEncryptionQueryData(encryptionChanges),
      ...(modeSettings.psk && psk !== undefined && psk !== savedPsk
        ? {authentication: {'wpa-psk': {psk}}}
        : {}),
      ...(modeChanged && !modeSettings.psk && hasSavedPsk
        ? {authentication: {'wpa-psk': {no: true}}}
        : {}),
    };

    return Object.keys(queryData).length > 0
      ? makeConfigurationQueries(this.entity.name, queryData)
      : [];
  }

  public getMasterEntity(): WifiMasterEntity | null {
    const master = this.entity.deviceEntities.find((item) => this.entity.name.startsWith(`${item.name}/`));

    return master ? master as WifiMasterEntity : null;
  }

  private isEncryptionModeRequestValid(
    mode: WifiEncryption,
    psk: string | undefined,
    wepKey: string | undefined,
    hasPsk: boolean,
    hasWepKey: boolean,
  ): boolean {
    const settings = WifiEncryptionHelper.getModeSettings(mode);
    const checks: Array<[boolean, string]> = [
      [psk !== undefined && !settings.psk, 'does not use a PSK'],
      [wepKey !== undefined && mode !== WIFI_ENCRYPTION.WEP, 'does not use a WEP key'],
      [settings.psk && psk === '', 'needs a non-empty PSK'],
      [settings.psk && psk === undefined && !hasPsk, 'needs a saved or supplied PSK'],
      [mode === WIFI_ENCRYPTION.WEP && wepKey === '', 'needs a non-empty WEP key'],
      [mode === WIFI_ENCRYPTION.WEP && wepKey === undefined && !hasWepKey, 'needs a saved or supplied WEP key'],
      [settings.wpa3Feature && !this.entity.ctx.hasFeature(KNOWN_FEATURE.WPA3), 'needs the wpa3 feature'],
      [settings.eap && !this.entity.ctx.isComponentInstalled(KNOWN_COMPONENT.WPA_EAP), 'needs the wpa-eap component'],
    ];

    for (const [invalid, reason] of checks) {
      if (invalid) {
        this.warnEncryptionMode(mode, reason);

        return false;
      }
    }

    return true;
  }

  private getModeEncryptionChanges(
    mode: WifiEncryption,
    modeChanged: boolean,
    wepKey: string | undefined,
  ): Record<string, unknown> {
    const settings = WifiEncryptionHelper.getModeSettings(mode);
    const savedKeys: unknown = this.encryption.readConfig().key;
    const keyRemovals = (Array.isArray(savedKeys) ? savedKeys.filter(isSavedWepKey) : [])
      .map(({id}) => ({id, no: true}));

    return {
      ...(modeChanged ? {
        enable: settings.enable,
        wpa: settings.wpa,
        wpa2: settings.wpa2,
        wpa3: settings.wpa3,
        owe: settings.owe,
      } : {}),
      ...(mode === WIFI_ENCRYPTION.WEP && wepKey !== undefined
        ? {key: [{hex: wepKey, id: 1, default: true}]}
        : {}),
      ...(modeChanged && mode !== WIFI_ENCRYPTION.WEP && keyRemovals.length > 0
        ? {key: keyRemovals}
        : {}),
    };
  }

  private getEncryptionQueryData(changes: Record<string, unknown>): GenericObject {
    const data = this.encryption.patchConfig(changes)[0]?.data;

    if (data === undefined || typeof data !== 'object' || Array.isArray(data)) {
      return {};
    }

    const encryption = (data as Record<string, unknown>)['encryption'];

    return encryption === undefined ? {} : {encryption};
  }

  private warnEncryptionMode(mode: WifiEncryption, reason: string): void {
    this.entity.ctx.logger.warning(
      `${this.entity.name}: Wi-Fi encryption mode ${mode} ${reason}; no queries returned`,
    );
  }
}
