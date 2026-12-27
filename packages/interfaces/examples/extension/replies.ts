import type {DeviceProfile, DeviceResponses} from '@rci-tools/interfaces';

export const mwsMobileReplies: DeviceResponses = {
  show: {
    MwsMobile10: {
      id: 'MwsMobile10',
      type: 'MwsMobile',
      description: 'Extender modem',
      traits: ['Mobile', 'Mac', 'Ethernet', 'Ip', 'Ip6', 'Supplicant', 'EthernetIp', 'Bridge', 'MwsMobile'],
      link: 'up',
      connected: 'no',
      state: 'up',
      mtu: 1500,
      ipv6: {},
      mws: {
        cid: '00000000-0000-0000-0000-000000000000',
        interface: 'UsbLte0',
      },
      summary: {
        layer: {
          conf: 'running',
          link: 'pending',
          ipv4: 'disabled',
          ipv6: 'disabled',
          ctrl: 'running',
        },
      },
      details: {
        'base': {layer: 'conf', status: 'running', age: 10},
        'ethernet': {layer: 'link', status: 'pending', age: 10},
        'l3-base': {layer: 'ctrl', status: 'running', age: 10},
        'ip': {layer: 'ipv4', status: 'disabled', age: 10},
        'ip6': {layer: 'ipv6', status: 'disabled', age: 10},
      },
    },
    MwsMobile11: {
      id: 'MwsMobile11',
      type: 'MwsMobile',
      description: 'Extender modem 2',
      traits: ['Mobile', 'Mac', 'Ethernet', 'Ip', 'Ip6', 'Supplicant', 'EthernetIp', 'Bridge', 'MwsMobile'],
      link: 'down',
      connected: 'no',
      state: 'down',
      mtu: 1500,
      ipv6: {},
      mws: {
        cid: '00000000-0000-0000-0000-000000000001',
        interface: 'UsbLte1',
      },
      summary: {
        layer: {
          conf: 'disabled',
          link: 'disabled',
          ipv4: 'disabled',
          ipv6: 'disabled',
          ctrl: 'disabled',
        },
      },
      details: {
        base: {layer: 'conf', status: 'disabled', age: 10},
      },
    },
  },
  sc: {
    MwsMobile10: {
      description: 'Extender modem',
      ip: {
        'address': {address: '192.0.2.20', mask: '255.255.255.0'},
        'mtu': '1500',
        'name-servers': true,
      },
    },
    MwsMobile11: {
      description: 'Extender modem 2',
      ip: {
        'address': {address: '192.0.2.21', mask: '255.255.255.0'},
        'mtu': '1500',
        'name-servers': true,
      },
    },
  },
};

export const vlanReplies: DeviceResponses = {
  show: {
    'GigabitEthernet0': {
      id: 'GigabitEthernet0',
      type: 'GigabitEthernet',
      description: '',
      traits: ['Mac', 'Switch', 'EthernetPort', 'MtkSwitch', 'MtkGigabitEthernet'],
      link: 'up',
      connected: 'yes',
      state: 'up',
      summary: {layer: {conf: 'running', link: 'running'}},
    },
    'GigabitEthernet0/Vlan1': {
      id: 'GigabitEthernet0/Vlan1',
      type: 'Vlan',
      description: 'Home VLAN',
      traits: ['Mac', 'Ethernet', 'Ip', 'Ip6', 'Supplicant', 'EthernetIp', 'Vlan'],
      link: 'up',
      connected: 'yes',
      state: 'up',
      summary: {layer: {conf: 'running', link: 'running', ctrl: 'running'}},
    },
  },
  sc: {
    'GigabitEthernet0/Vlan1': {
      description: 'Home VLAN',
      ip: {
        'dhcp': {client: {'hostname': 'home-vlan', 'dns-routes': true, 'routes': true}},
        'mtu': '1500',
        'name-servers': true,
      },
      up: true,
    },
  },
};

export const routerRuntime: DeviceProfile = {mode: 'router', components: {}, features: {}};
