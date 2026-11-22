import type * as Capabilities from './capabilities';
import type {AssertNever, CapabilityKeys, EntityKeys, KeyMismatches} from './capability';
import type {InterfaceEntityType} from './entity-model.types';

export type EntityKeysCheck = AssertNever<KeyMismatches<InterfaceEntityType>>;
export type UnusedCapabilitiesCheck = AssertNever<
  Exclude<CapabilityKeys<typeof Capabilities>, EntityKeys<InterfaceEntityType>>
>;
