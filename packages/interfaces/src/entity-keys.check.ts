import type * as Capabilities from './capabilities';
import type {AssertNever, CapabilityKeys, EntityKeys, KeyMismatches} from './capability';
import type {CoreEntityType} from './entity-model.types';

export type EntityKeysCheck = AssertNever<KeyMismatches<CoreEntityType>>;
export type UnusedCapabilitiesCheck = AssertNever<
  Exclude<CapabilityKeys<typeof Capabilities>, EntityKeys<CoreEntityType>>
>;
