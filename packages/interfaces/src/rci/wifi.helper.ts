import * as _ from 'lodash-es';
import {WIFI_ENCRYPTION, type WifiEncryption} from './constants';
import type {WifiInterfaceReadConfiguration} from './types';

export interface WifiEncryptionModeSettings {
  enable: boolean;
  wpa: boolean;
  wpa2: boolean;
  wpa3: boolean | {'enable': true; 'suite-b': true};
  owe: boolean;
  psk: boolean;
  eap: boolean;
  wpa3Feature: boolean;
}

export const readWpa3 = (value: unknown): {enabled: boolean; suiteB: boolean} => {
  if (_.isBoolean(value)) {
    return {enabled: value, suiteB: false};
  }

  if (!_.isPlainObject(value)) {
    return {enabled: false, suiteB: false};
  }

  const config = value as {'enabled'?: unknown; 'enable'?: unknown; 'suite-b'?: unknown};
  const suiteB = config['suite-b'] === true;
  const enabled = config.enabled ?? config.enable ?? suiteB;

  return {enabled: Boolean(enabled), suiteB};
};

const MODE_SETTINGS: Record<WifiEncryption, WifiEncryptionModeSettings> = {
  [WIFI_ENCRYPTION.NONE]: {
    enable: false,
    wpa: false,
    wpa2: false,
    wpa3: false,
    owe: false,
    psk: false,
    eap: false,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WEP]: {
    enable: true,
    wpa: false,
    wpa2: false,
    wpa3: false,
    owe: false,
    psk: false,
    eap: false,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA]: {
    enable: true,
    wpa: true,
    wpa2: false,
    wpa3: false,
    owe: false,
    psk: true,
    eap: false,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA2]: {
    enable: true,
    wpa: false,
    wpa2: true,
    wpa3: false,
    owe: false,
    psk: true,
    eap: false,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA_WPA2]: {
    enable: true,
    wpa: true,
    wpa2: true,
    wpa3: false,
    owe: false,
    psk: true,
    eap: false,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA3]: {
    enable: true,
    wpa: false,
    wpa2: false,
    wpa3: true,
    owe: false,
    psk: true,
    eap: false,
    wpa3Feature: true,
  },
  [WIFI_ENCRYPTION.WPA2_WPA3]: {
    enable: true,
    wpa: false,
    wpa2: true,
    wpa3: true,
    owe: false,
    psk: true,
    eap: false,
    wpa3Feature: true,
  },
  [WIFI_ENCRYPTION.OWE]: {
    enable: true,
    wpa: false,
    wpa2: false,
    wpa3: false,
    owe: true,
    psk: false,
    eap: false,
    wpa3Feature: true,
  },
  [WIFI_ENCRYPTION.WPA2_EAP]: {
    enable: true,
    wpa: false,
    wpa2: true,
    wpa3: false,
    owe: false,
    psk: false,
    eap: true,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA_WPA2_EAP]: {
    enable: true,
    wpa: true,
    wpa2: true,
    wpa3: false,
    owe: false,
    psk: false,
    eap: true,
    wpa3Feature: false,
  },
  [WIFI_ENCRYPTION.WPA2_WPA3_EAP_TRANSITION]: {
    enable: true,
    wpa: false,
    wpa2: true,
    wpa3: true,
    owe: false,
    psk: false,
    eap: true,
    wpa3Feature: true,
  },
  [WIFI_ENCRYPTION.WPA3_EAP]: {
    enable: true,
    wpa: false,
    wpa2: false,
    wpa3: true,
    owe: false,
    psk: false,
    eap: true,
    wpa3Feature: true,
  },
  [WIFI_ENCRYPTION.WPA3_EAP_SUITE_B]: {
    enable: true,
    wpa: false,
    wpa2: false,
    wpa3: {'enable': true, 'suite-b': true},
    owe: false,
    psk: false,
    eap: true,
    wpa3Feature: true,
  },
};

export class WifiEncryptionHelper {
  public static getEncryptionMode(
    wifiInterfaceConfiguration: WifiInterfaceReadConfiguration,
    wpaEapInstalled: boolean,
  ): WifiEncryption | null {
    const enc = wifiInterfaceConfiguration.encryption;

    if (!enc?.enable) {
      return WIFI_ENCRYPTION.NONE;
    }

    const hasPsk = _.has(wifiInterfaceConfiguration, 'authentication.wpa-psk.psk');
    const wpa3 = readWpa3(enc.wpa3);
    const wpaConfigured = Boolean(enc.wpa);
    const wpa2Configured = Boolean(enc.wpa2);
    const wpa3Configured = wpa3.enabled;
    const oweConfigured = Boolean(enc.owe);

    // The logic below mirrors the device firmware & SHOULD NOT be changed.
    if (wpaConfigured && wpa2Configured) {
      return !hasPsk && wpaEapInstalled ? WIFI_ENCRYPTION.WPA_WPA2_EAP : WIFI_ENCRYPTION.WPA_WPA2;
    }

    if (wpa2Configured && wpa3Configured) {
      return !hasPsk && wpaEapInstalled
        ? WIFI_ENCRYPTION.WPA2_WPA3_EAP_TRANSITION
        : WIFI_ENCRYPTION.WPA2_WPA3;
    }

    if (wpaConfigured) {
      return WIFI_ENCRYPTION.WPA;
    }

    if (wpa2Configured) {
      return !hasPsk && wpaEapInstalled ? WIFI_ENCRYPTION.WPA2_EAP : WIFI_ENCRYPTION.WPA2;
    }

    if (wpa3Configured) {
      if (!hasPsk && wpaEapInstalled) {
        return wpa3.suiteB ? WIFI_ENCRYPTION.WPA3_EAP_SUITE_B : WIFI_ENCRYPTION.WPA3_EAP;
      }

      return WIFI_ENCRYPTION.WPA3;
    }

    if (oweConfigured) {
      return WIFI_ENCRYPTION.OWE;
    }

    return this.hasWepKey(enc.key) ? WIFI_ENCRYPTION.WEP : null;
  }

  public static getModeSettings(mode: WifiEncryption): WifiEncryptionModeSettings {
    return MODE_SETTINGS[mode];
  }

  public static isKnownMode(mode: string): mode is WifiEncryption {
    return Object.hasOwn(MODE_SETTINGS, mode);
  }

  public static hasWepKey(value: unknown): boolean {
    return Array.isArray(value) && value.some((item: unknown) => {
      if (!_.isPlainObject(item)) {
        return false;
      }

      const key = item as {hex?: unknown; no?: unknown};

      return typeof key.hex === 'string' && key.hex.length > 0 && key.no !== true;
    });
  }
}
