// Compile-time expectations (checked by `tsc`, never run)
import {
  type AssertNever,
  Capability,
  type CapabilityKeys,
  type EntityKeys,
  InterfaceEntity,
  type KeyMismatches,
  type With,
  has,
} from './core';
import type * as Capabilities from './capabilities';
import {Ipv4, Roles} from './capabilities';
import type {OtherEntity, PortEntity, VlanEntity} from './entities';

declare const all: InterfaceEntity[];
declare const vlan: VlanEntity;
declare const other: OtherEntity;

export type EntityKeysCheck = AssertNever<KeyMismatches<VlanEntity | PortEntity | OtherEntity>>;
export type UnusedCapabilitiesCheck = AssertNever<
  Exclude<CapabilityKeys<typeof Capabilities>, EntityKeys<VlanEntity | PortEntity | OtherEntity>>
>;

class BadEntity extends InterfaceEntity {
  public readonly ipv4 = new Ipv4(this);
}

// @ts-expect-error — capability property name must match its key
type BadEntityKeysCheck = AssertNever<KeyMismatches<BadEntity>>;

class Unused extends Capability<'unused'> {
  public static readonly key = 'unused';
}

// @ts-expect-error — every exported capability key must occur on an entity
type UnusedCapabilitiesCheckWithExtra = AssertNever<Exclude<
  CapabilityKeys<typeof Capabilities & {Unused: typeof Unused}>,
  EntityKeys<VlanEntity | PortEntity | OtherEntity>
>>;

// narrowing through filter
const a = all.filter((e) => has(e, Roles));
a[0]?.roles.hasRole('inet');
const b = all.filter((e) => has(e, Ipv4) && has(e, Roles));
b[0]?.ip.getCurrentAddress();
b[0]?.roles.getRoles();

// a value condition breaks predicate inference...
const c = all.filter((e) => has(e, Roles) && e.roles.hasRole('inet'));
// @ts-expect-error — result is InterfaceEntity[] again
c[0]?.roles;
// ...two-step filter or explicit predicate fix it
all.filter((e) => has(e, Roles)).filter((e) => e.roles.hasRole('inet'))[0]?.roles;
all.filter((e): e is With<typeof Roles> => has(e, Roles) && e.roles.hasRole('inet'))[0]?.roles;

// fields an entity did not declare do not exist
vlan.mtu.readConfig();
// @ts-expect-error — the key brand is not reachable by name
vlan.ip.__key;
// @ts-expect-error — capabilities with different keys are distinct
const r: Roles = vlan.ip;
class BadKey extends Capability<'ip'> {
  public static readonly key = 'ipv4';
}
// @ts-expect-error — static key must match Capability<K>
vlan.get(BadKey);
// @ts-expect-error — OtherEntity has no `mtu`
other.mtu;
// @ts-expect-error — base type has no capabilities until narrowed
all[0]?.ip;
