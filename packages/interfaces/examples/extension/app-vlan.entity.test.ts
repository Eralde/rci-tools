import {describe, expect, it} from 'vitest';
import {VlanEntity, createEntityModel} from '@rci-tools/interfaces';
import {appPlugin} from './app-plugin';
import {routerRuntime, vlanReplies} from './replies';
import {AppVlanEntity} from './app-vlan.entity';

interface VlanScReply {
  description: string;
  ip: {
    'dhcp': {client: {'hostname': string; 'dns-routes': boolean; 'routes': boolean}};
    'mtu': string;
    'name-servers': boolean;
  };
  up: boolean;
}

describe('VLAN extension example', () => {
  it('the app class replaces the core VLAN class', () => {
    const collection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(vlanReplies);
    const vlan = collection.get('GigabitEthernet0/Vlan1');

    if (!vlan || !('dhcpHostname' in vlan)) {
      throw new Error('VLAN fixture did not resolve with the app DHCP hostname field');
    }

    expect(vlan).toBeInstanceOf(AppVlanEntity);
    expect(vlan.dhcpHostname.readConfig()).toBe('home-vlan');
  });

  it('dhcpHostname builds a write query; the next snapshot reads it', () => {
    const collection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(vlanReplies);
    const vlan = collection.get('GigabitEthernet0/Vlan1');

    if (!vlan || !('dhcpHostname' in vlan)) {
      throw new Error('VLAN fixture did not resolve with the app DHCP hostname field');
    }

    expect(vlan.dhcpHostname.writeConfig('office-vlan')).toEqual([{
      path: 'interface',
      data: {ip: {dhcp: {client: {hostname: 'office-vlan'}}}, name: 'GigabitEthernet0/Vlan1'},
      extractData: false,
    }]);

    const currentVlanSc = vlanReplies.sc['GigabitEthernet0/Vlan1'] as VlanScReply;
    const nextReplies = {
      ...vlanReplies,
      sc: {
        ...vlanReplies.sc,
        'GigabitEthernet0/Vlan1': {
          ...currentVlanSc,
          ip: {
            ...currentVlanSc.ip,
            dhcp: {
              ...currentVlanSc.ip.dhcp,
              client: {
                ...currentVlanSc.ip.dhcp.client,
                hostname: 'office-vlan',
              },
            },
          },
        },
      },
    };
    const nextCollection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(nextReplies);
    const nextVlan = nextCollection.get('GigabitEthernet0/Vlan1');

    if (!nextVlan || !('dhcpHostname' in nextVlan)) {
      throw new Error('Updated VLAN snapshot did not resolve with the app DHCP hostname field');
    }

    expect(nextVlan.dhcpHostname.readConfig()).toBe('office-vlan');
  });

  it('a VLAN draft is built as the app class', () => {
    const collection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(vlanReplies);
    const parent = collection.get('GigabitEthernet0');

    if (!parent) {
      throw new Error('VLAN fixture is missing GigabitEthernet0');
    }

    const draft = collection.create(VlanEntity, {parent, index: 5});

    expect(draft).toBeInstanceOf(AppVlanEntity);
    expect(draft.name).toBe('GigabitEthernet0/Vlan5');
  });
});
