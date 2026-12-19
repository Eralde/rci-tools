import {describe, expect, it} from 'vitest';
import {ENTITY_STATUS, type EntityStatusInfo, createEntityModel} from '@rci-tools/interfaces';
import {appPlugin} from './app-plugin';
import {routerRuntime, wireguardReplies} from './replies';

describe('WireGuard status example', () => {
  it('a disabled interface stays DISABLED: the app link processor does not match it', () => {
    const entity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard0');

    expect(entity?.getStatus()).toEqual<EntityStatusInfo>({
      kind: 'disabled',
      status: ENTITY_STATUS.DISABLED,
      type: 'INFO',
    });
  });

  it('the app processor explains a pending link: no peer has a handshake', () => {
    const entity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(wireguardReplies)
      .get('Wireguard1');

    expect(entity?.getStatus()).toEqual<EntityStatusInfo>({
      kind: 'pending',
      status: 'WG_NO_HANDSHAKE',
      type: 'WARNING',
    });
  });
});
