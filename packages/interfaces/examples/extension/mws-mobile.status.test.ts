import {describe, expect, it} from 'vitest';
import {ENTITY_STATUS, type EntityStatusInfo, createEntityModel} from '@rci-tools/interfaces';
import {appPlugin} from './app-plugin';
import {routerRuntime, mwsMobileReplies} from './replies';

describe('MwsMobile status example', () => {
  it('a disabled interface stays DISABLED: the app link processor does not match it', () => {
    const entity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(mwsMobileReplies)
      .get('MwsMobile11');

    expect(entity?.getStatus()).toEqual<EntityStatusInfo>({
      kind: 'disabled',
      status: ENTITY_STATUS.DISABLED,
      type: 'INFO',
    });
  });

  it('the app processor explains a pending link: no Ethernet link', () => {
    const entity = createEntityModel({plugins: [appPlugin], runtime: () => routerRuntime})
      .fromResponses(mwsMobileReplies)
      .get('MwsMobile10');

    expect(entity?.getStatus()).toEqual<EntityStatusInfo>({
      kind: 'pending',
      status: 'MWS_NO_LINK',
      type: 'WARNING',
    });
  });
});
