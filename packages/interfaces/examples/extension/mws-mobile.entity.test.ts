import {describe, expect, it} from 'vitest';
import {
  CommonEntity,
  type DeviceInterfaceType,
  createEntityModel,
  has,
} from '@rci-tools/interfaces';
import {appPlugin} from './app-plugin';
import {routerRuntime, mwsMobileReplies, vlanReplies} from './replies';
import {Mws} from './mws.capability';
import {MwsMobileEntity} from './mws-mobile.entity';

describe('MwsMobile extension example', () => {
  it('resolves MwsMobile10 to the app entity', () => {
    const collection = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(mwsMobileReplies);
    const entity = collection.get('MwsMobile10');

    expect(entity).toBeInstanceOf(MwsMobileEntity);
    expect(entity).not.toBeInstanceOf(CommonEntity);
    expect(entity?.type).toBe<DeviceInterfaceType>('MwsMobile');
    expect(entity && has(entity, Mws)).toBe(true);
  });

  it('has() finds the app capability and field; a core entity has none', () => {
    const mwsMobile = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(mwsMobileReplies)
      .get('MwsMobile10');

    expect(mwsMobile && has(mwsMobile, Mws)).toBe(true);

    if (mwsMobile && has(mwsMobile, Mws)) {
      expect(mwsMobile.mws.getCurrentInterfaceName()).toBe('UsbLte0');
    }

    const repliesWithoutInterface = {
      ...mwsMobileReplies,
      show: {
        ...mwsMobileReplies.show,
        MwsMobile11: {
          ...mwsMobileReplies.show['MwsMobile11'],
          mws: {interface: ''},
        },
      },
    };
    const withoutInterface = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(repliesWithoutInterface)
      .get('MwsMobile11');

    expect(withoutInterface && has(withoutInterface, Mws)).toBe(true);

    if (withoutInterface && has(withoutInterface, Mws)) {
      expect(withoutInterface.mws.getCurrentInterfaceName()).toBe(null);
    }

    const core = createEntityModel({runtime: () => routerRuntime}).fromResponses(vlanReplies)
      .get('GigabitEthernet0');

    expect(core && has(core, Mws)).toBe(false);
  });
});
