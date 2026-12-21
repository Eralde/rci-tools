import type {DeviceProfile, DeviceResponses} from '@rci-tools/interfaces';

// KN-3811, firmware 6.00. WireGuard show/sc replies; keys are redacted in the saved capture.
// Trimmed to the fields this example reads.
export const wireguardReplies: DeviceResponses = {
  show: {
    Wireguard0: {
      id: 'Wireguard0',
      type: 'Wireguard',
      description: 'Wireguard VPN Server',
      traits: ['Ip', 'Ip6', 'Wireguard'],
      link: 'down',
      connected: 'no',
      state: 'down',
      wireguard: {
        'public-key': '<redacted>',
        'listen-port': 41495,
        'status': 'down',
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
        'base': {layer: 'conf', status: 'disabled', age: 1737},
        'l3-base': {layer: 'ctrl', status: 'running', age: 1737},
        'ip': {layer: 'ipv4', status: 'running', age: 1737},
        'ip6': {layer: 'ipv6', status: 'disabled', age: 1737},
        'wireguard': {layer: 'link', status: 'running', age: 1737},
      },
    },
    // Wireguard1: enabled, one peer that never answers (KN-3811, captured 2026-12-19).
    Wireguard1: {
      id: 'Wireguard1',
      type: 'Wireguard',
      description: '_test',
      traits: ['Ip', 'Ip6', 'Wireguard'],
      link: 'down',
      connected: 'no',
      state: 'up',
      wireguard: {
        'public-key': '<redacted>',
        'listen-port': 43347,
        'status': 'up',
        'peer': [{
          'public-key': '<redacted>',
          'last-handshake': 2147483647,
          'online': false,
        }],
      },
      summary: {
        layer: {
          conf: 'running',
          link: 'pending',
          ipv4: 'pending',
          ipv6: 'pending',
          ctrl: 'pending',
        },
      },
      details: {
        'base': {layer: 'conf', status: 'running', age: 272},
        'l3-base': {layer: 'ctrl', status: 'running', age: 274},
        'ip': {layer: 'ipv4', status: 'running', age: 274},
        'ip6': {layer: 'ipv6', status: 'running', age: 271},
        'wireguard': {layer: 'link', status: 'pending', age: 274},
      },
    },
  },
  sc: {
    Wireguard0: {
      description: 'Wireguard VPN Server',
      ip: {
        'address': {address: '172.16.6.1', mask: '255.255.255.0'},
        'mtu': '1324',
        'name-servers': true,
      },
      wireguard: {
        'listen-port': {port: 41495},
      },
    },
  },
};

// KN-4310, firmware 6.00. VLAN show/sc replies; the sc hostname 'Keenetic-8934' is replaced with 'home-vlan'.
// Trimmed to the fields this example reads.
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

export const routerRuntime: DeviceProfile = {mode: 'router', components: {wireguard: true}, features: {}};
