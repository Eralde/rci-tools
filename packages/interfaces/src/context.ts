import * as _ from 'lodash-es';

export interface ModelLogger {
  info(message: string, ...data: unknown[]): void;
  warning(message: string, ...data: unknown[]): void;
  error(message: string, ...data: unknown[]): void;
}

// Device mode and capabilities supplied to the model.
export interface DeviceProfile {
  mode: string;
  components: Record<string, boolean>;
  features: Record<string, boolean>;
}

// What entities, traits, fields and status processors get.
// Device data is read from the runtime provider on every access (no snapshot).
export interface ModelContext {
  readonly logger: ModelLogger;
  hasFeature(name: string): boolean;
  isComponentInstalled(name: string): boolean;
  isInRouterMode(): boolean;
  isDslDevice(): boolean;
  getParentDslInterface(): string;
}

// Feature names known to `model` (device features are plain strings)
export const KNOWN_FEATURE = {
  WPA3: 'wpa3',
  WIFI_FT: 'wifi_ft',
  WIFI7: 'wifi7',
} as const;

export const KNOWN_COMPONENT = {
  WPA_EAP: 'wpa-eap',
} as const;

const ROUTER_MODE = 'router';
const COMPONENT_DSL = 'dsl';
const COMPONENT_USBDSL = 'usbdsl';

export const createModelContext = (runtime: () => DeviceProfile, logger: ModelLogger): ModelContext => {
  const isComponentInstalled = (name: string): boolean => {
    return Boolean(_.get(runtime().components, name.toLowerCase()));
  };

  return {
    logger,
    hasFeature: (name) => Boolean(_.get(runtime().features, name)),
    isComponentInstalled,
    isInRouterMode: () => runtime().mode === ROUTER_MODE,
    isDslDevice: () => {
      return isComponentInstalled(COMPONENT_DSL) || isComponentInstalled(COMPONENT_USBDSL);
    },
    getParentDslInterface: () => isComponentInstalled(COMPONENT_USBDSL) ? 'UsbDsl0' : 'Dsl0',
  };
};
