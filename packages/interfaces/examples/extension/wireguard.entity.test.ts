import {describe, expect, it} from 'vitest';
import {
  CommonEntity,
  type DeviceInterfaceType,
  type DeviceProfile,
  Isp,
  createEntityModel,
  has,
} from '@rci-tools/interfaces';
import {appPlugin} from './app-plugin';
import {routerRuntime, vlanReplies, wireguardReplies} from './replies';
import {Wireguard} from './wireguard.capability';
import {WireguardEntity} from './wireguard.entity';

describe('WireGuard extension example', () => {
  it('resolves Wireguard0 to the app entity', () => {
    const collection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies);
    const entity = collection.get('Wireguard0');

    expect(entity).toBeInstanceOf(WireguardEntity);
    expect(entity).not.toBeInstanceOf(CommonEntity);
    expect(entity?.type).toBe<DeviceInterfaceType>('Wireguard');
    expect(entity && has(entity, Isp)).toBe(true);
  });

  it('has() finds the app capability; a core entity has none', () => {
    const wireguard = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard0');

    expect(wireguard && has(wireguard, Wireguard)).toBe(true);

    if (wireguard && has(wireguard, Wireguard)) {
      expect(wireguard.wireguard.listenPort.readConfig()).toBe(41495);
    }

    const core = createEntityModel({runtime: () => routerRuntime}).fromResponses(vlanReplies)
      .get('GigabitEthernet0');

    expect(core && has(core, Wireguard)).toBe(false);
  });

  it('the app entity chooses its own Ipv4: mtu is available', () => {
    const entity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard0');

    if (!entity || !has(entity, Wireguard)) {
      throw new Error('Wireguard0 did not resolve with the Wireguard capability');
    }

    expect(entity.ip.mtu.readConfig()).toBe('1324');
    expect(entity.ip.mtu.writeConfig('1400')).toEqual([{
      path: 'interface',
      data: {ip: {mtu: '1400'}, name: 'Wireguard0'},
      extractData: false,
    }]);
  });

  it('listenPort needs the wireguard component', () => {
    const unavailableRuntime: DeviceProfile = {mode: 'router', components: {}, features: {}};
    const availableEntity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard0');
    const unavailableEntity = createEntityModel({plugins: [appPlugin], runtime: () => unavailableRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard0');

    if (
      !availableEntity || !has(availableEntity, Wireguard) || !unavailableEntity || !has(unavailableEntity, Wireguard)
    ) {
      throw new Error('Wireguard0 did not resolve with the Wireguard capability');
    }

    expect(availableEntity.wireguard.listenPort.writeConfig(51820)).toEqual([{
      path: 'interface',
      data: {name: 'Wireguard0', wireguard: {'listen-port': {port: 51820}}},
      extractData: false,
    }]);
    expect(unavailableEntity.wireguard.listenPort.writeConfig(51820)).toEqual([]);
  });
});
