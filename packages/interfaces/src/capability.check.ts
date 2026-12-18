import {type AssertNever, Capability, type KeyMismatches} from './capability';
import {InterfaceEntity} from './entity/interface.entity';
import {Ipv4, Roles} from './capabilities';

declare const entity: InterfaceEntity;
declare const ip: Ipv4;

// @ts-expect-error — the key brand must not appear in the public type surface
entity.ip.__key; // eslint-disable-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unused-expressions

// @ts-expect-error — capabilities with different keys cannot be assigned
const _roles: Roles = ip;

class BadKey extends Capability<'ip'> {
  public static readonly key = 'ipv4';
}

// @ts-expect-error — static key must match Capability<K>
entity.get(BadKey);

class MixedCapabilityEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip: Ipv4 | Roles = this.use(new Ipv4(this));
}

// @ts-expect-error — a union capability must include every key in its property name
type _MixedCapabilityKeys = AssertNever<KeyMismatches<MixedCapabilityEntity>>;
