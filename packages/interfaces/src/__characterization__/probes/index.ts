import {createEthernetProbes} from './ethernet.probes';
import {createWifiProbes} from './wifi.probes';
import {createTunnelIp46Probes} from './tunnel-ip46.probes';
import {createMobileProbes} from './mobile.probes';
import {createDslProbes} from './dsl.probes';

export const SCENARIOS: string[] = [
  'ethernet',
  'wifi',
  'wifi-wpa3',
  'tunnel-ip46',
  'mobile',
  'dsl',
  'usbdsl',
  'usbdsl-usb',
  'usbdsl-both',
  'dsl-ipvc-root',
  'device-capture',
];
export const ALL_PROBES = [
  ...createEthernetProbes(),
  ...createWifiProbes(),
  ...createTunnelIp46Probes(),
  ...createMobileProbes(),
  ...createDslProbes(),
];
