import {describe, expect, it} from 'vitest';
import * as api from './index';
import type {AssertNever, EntityCore, KeyMismatches, With} from './index';
import type {InterfaceEntityType} from './entity-model.types';
import type {Ipv4} from './capabilities/ipv4';

const CAPABILITY_EXPORTS = [
  'has',
  'InterfaceEntity',
  'Capability',
  'Ipv4',
  'Isp',
  'Igmp',
  'Ipv6',
  'Roles',
  'Deletable',
  'Creatable',
  'InterlayerDeletable',
  'DslLink',
  'Mobile',
  'SimMobile',
  'Wifi',
  'Include',
  'interlayerCreation',
];

const MIXIN_EXPORTS = ['BaseTrait', 'IpTrait', 'RolesTrait', 'DelayedInitActions', 'CreateDeleteTrait'];

export type PublicApiTypes = [With<typeof Ipv4>, AssertNever<KeyMismatches<InterfaceEntityType>>, EntityCore];

describe('public API', () => {
  it('exports the capability model', () => {
    for (const name of CAPABILITY_EXPORTS) {
      expect(name in api).toBe(true);
    }
  });

  it('drops the mixin model', () => {
    for (const name of MIXIN_EXPORTS) {
      expect(name in api).toBe(false);
    }
  });
});
