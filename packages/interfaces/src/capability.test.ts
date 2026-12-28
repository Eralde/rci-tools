import {describe, expect, it, vi} from 'vitest';
import {type ModelContext, createModelContext} from './context';
import {Capability, has} from './capability';
import {Include, InterlayerDeletable, Ipv6, Mobile, Roles, SimMobile} from './capabilities';
import {unavailable} from './fields';
// The field is internal: the fields index does not export it.
// eslint-disable-next-line no-restricted-imports
import {IncludeListField} from './fields/list/include.list.field';
// The field is internal: the fields index does not export it.
// eslint-disable-next-line no-restricted-imports
import {RoleListField} from './fields/list/role.list.field';
import {InterfaceEntity} from './entity/interface.entity';
import {NETWORK_ROLE} from './rci';
import type {EntityDto} from './entity-model.types';
import {
  ENTITY_STATUS,
  type EntityStatusInfo,
  type LayerProcessor,
  type ProcessLayerArgument,
  STATUS_TYPE,
} from './entity-status';

class ValueCapability extends Capability<'value'> {
  public static readonly key = 'value';
}

class OtherValueCapability extends Capability<'value'> {
  public static readonly key = 'value';
}

class FirstProcessor implements LayerProcessor {
  public readonly layer = 'link';
  public readonly processedDetails = ['first'];
  public readonly tag = 'first';

  public processLayer(_data: ProcessLayerArgument): EntityStatusInfo {
    return {kind: 'pending', status: ENTITY_STATUS.FAIL_LINK, type: STATUS_TYPE.WARNING};
  }
}

class SecondProcessor implements LayerProcessor {
  public readonly layer = 'link';
  public readonly processedDetails = ['second'];
  public readonly tag = 'second';

  public processLayer(_data: ProcessLayerArgument): EntityStatusInfo {
    return {kind: 'pending', status: ENTITY_STATUS.NO_IPV4, type: STATUS_TYPE.WARNING};
  }
}

class ProcessedCapability extends Capability<'processed'> {
  public static readonly key = 'processed';
  public override readonly processor = FirstProcessor;
}

class PortRoles extends Roles {
  constructor(entity: InterfaceEntity, _port: string) {
    super(entity);
  }

  public readRoleOwnerName(): string {
    return this.getRoleOwnerName();
  }
}

function createContext(warning: ModelContext['logger']['warning'] = () => undefined): ModelContext {
  return createModelContext(
    () => ({
      mode: 'router',
      components: {},
      features: {},
    }),
    {info: () => undefined, warning, error: () => undefined},
  );
}

function createDto(show: Record<string, unknown> = {}, sc: EntityDto['sc'] = {}): EntityDto {
  return {
    sc,
    show: {id: 'Test0', type: 'Test', ...show},
  };
}

class CapabilityEntity extends InterfaceEntity {
  public readonly roles: PortRoles = this.use(new PortRoles(this, 'eth0'));
  public readonly lifecycle: InterlayerDeletable = this.use(new InterlayerDeletable(this, 'test'));
  public readonly ipv6: Ipv6 = this.use(new Ipv6(this));
  public readonly mobile: SimMobile = this.use(new SimMobile(this));
  public readonly include: Include = this.use(new Include(this));
  public readonly value: ValueCapability = this.use(new ValueCapability());
  public readonly processed: ProcessedCapability = this.use(new ProcessedCapability());

  constructor(dto: EntityDto, context: ModelContext = createContext()) {
    super(dto, context);
    this.plugProcessor(SecondProcessor);
  }
}

class MisnamedCapabilityEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly wrongName: ValueCapability = this.use(new ValueCapability());

  constructor(dto: EntityDto = createDto(), context: ModelContext = createContext()) {
    super(dto, context);
  }
}

const includeQuery = (member: Record<string, unknown>): unknown => ({
  path: 'interface',
  data: {include: member, name: 'Test0'},
  extractData: false,
});

const roleQuery = (...members: Record<string, unknown>[]): unknown[] => [{
  path: 'interface',
  data: {role: members, name: 'Test0'},
  extractData: false,
}];

describe('include list', () => {
  const vlanA = {interface: 'GigabitEthernet0/Vlan2'};
  const vlanB = {interface: 'GigabitEthernet0/Vlan3'};
  const vlanC = {interface: 'GigabitEthernet0/Vlan4'};

  const createEntity = (sc: EntityDto['sc'] = {include: [vlanA, vlanB]}): CapabilityEntity => {
    return new CapabilityEntity(createDto({}, sc));
  };

  it('reads the members', () => {
    const {include} = createEntity();

    expect(include.readConfig()).toEqual([vlanA, vlanB]);
    expect(include.getScalarList()).toEqual([vlanA.interface, vlanB.interface]);
    expect(createEntity({}).include.readConfig()).toEqual([]);
  });

  it('sends one object query to add a member', () => {
    expect(createEntity().include.addOne(vlanC)).toEqual([includeQuery(vlanC)]);
  });

  it('sends one object query with `no` to remove a member', () => {
    expect(createEntity().include.deleteOne(vlanA)).toEqual([includeQuery({...vlanA, no: true})]);
  });

  it('sends nothing to add a member that is there or remove one that is not', () => {
    const {include} = createEntity();

    expect(include.addOne(vlanA)).toEqual([]);
    expect(include.deleteOne(vlanC)).toEqual([]);
  });

  it('sends only the difference to set the list', () => {
    const {include} = createEntity();

    expect(include.setScalarList([vlanB.interface, vlanC.interface])).toEqual([
      includeQuery({...vlanA, no: true}),
      includeQuery(vlanC),
    ]);
    expect(include.setScalarList([vlanB.interface, vlanA.interface, vlanA.interface])).toEqual([]);
    expect(include.setScalarList([vlanA.interface, vlanC.interface, vlanC.interface])).toEqual([
      includeQuery({...vlanB, no: true}),
      includeQuery(vlanC),
    ]);
  });

  it('removes every member without clearing the list', () => {
    expect(createEntity().include.setScalarList([])).toEqual([
      includeQuery({...vlanA, no: true}),
      includeQuery({...vlanB, no: true}),
    ]);
    expect(createEntity({}).include.setScalarList([])).toEqual([]);
  });

  it('sends nothing when the field is not available', () => {
    const field = new IncludeListField(createEntity(), {requires: [unavailable()]});

    expect(field.addOne(vlanC)).toEqual([]);
    expect(field.deleteOne(vlanA)).toEqual([]);
    expect(field.setScalarList([vlanC.interface])).toEqual([]);
  });
});

describe('owned role list', () => {
  const assignedRole = {role: NETWORK_ROLE.IPTV, ifor: 'Ipoe0'};
  const ownRole = {role: NETWORK_ROLE.INET};

  const createField = (): RoleListField => {
    const entity = new CapabilityEntity(createDto({}, {role: [ownRole, assignedRole]}));

    return new RoleListField(entity);
  };

  it('reads all saved entries and exposes only entries without an owner as scalars', () => {
    const field = createField();

    expect(field.readConfig()).toEqual([ownRole, assignedRole]);
    expect(field.getScalarList()).toEqual([NETWORK_ROLE.INET]);
  });

  it('sets only the difference among roles without an owner', () => {
    const field = createField();

    expect(field.setScalarList([NETWORK_ROLE.VOIP])).toEqual(
      roleQuery({role: NETWORK_ROLE.INET, no: true}, {role: NETWORK_ROLE.VOIP}),
    );
  });

  it('adds and deletes plain roles without changing entries assigned by another interface', () => {
    const field = createField();
    const assignedRoleToAdd = {role: NETWORK_ROLE.VOIP, ifor: 'Ipoe0'};

    expect(field.addOne({role: NETWORK_ROLE.VOIP})).toEqual(roleQuery({role: NETWORK_ROLE.VOIP}));
    expect(field.deleteOne(ownRole)).toEqual(roleQuery({role: NETWORK_ROLE.INET, no: true}));
    expect(field.addOne(assignedRoleToAdd)).toEqual([]);
    expect(field.deleteOne(assignedRole)).toEqual([]);
  });

  it('rejects a whole-list write that changes an assigned entry and writes only the plain difference otherwise', () => {
    const field = createField();

    expect(field.writeConfig([{role: NETWORK_ROLE.VOIP}])).toEqual([]);
    expect(field.writeConfig([{role: NETWORK_ROLE.VOIP}, assignedRole])).toEqual(
      roleQuery({role: NETWORK_ROLE.INET, no: true}, {role: NETWORK_ROLE.VOIP}),
    );
  });

  it('warns and rejects a whole-list write that changes the assigned owner', () => {
    const warning = vi.fn();
    const entity = new CapabilityEntity(createDto({}, {role: [ownRole, assignedRole]}), createContext(warning));
    const field = new RoleListField(entity);

    expect(field.writeConfig([{role: NETWORK_ROLE.IPTV, ifor: 'Ipoe1'}])).toEqual([]);
    expect(warning).toHaveBeenCalledTimes(1);
    expect(warning).toHaveBeenCalledWith(
      'Test0: RoleListField cannot change role entries assigned by another interface',
    );
  });

  it('deleteAll removes plain entries while preserving entries assigned by another interface', () => {
    const field = createField();

    expect(field.deleteAll()).toEqual(roleQuery({role: NETWORK_ROLE.INET, no: true}));
  });
});

describe('owned role writes', () => {
  const assignedRole = {role: NETWORK_ROLE.IPTV, ifor: 'Ipoe0'};

  it('writes own role changes as a list of role objects', () => {
    const ownRole = {role: NETWORK_ROLE.INET};
    const {own} = new CapabilityEntity(createDto({}, {role: [ownRole, assignedRole]})).roles;

    expect(own.writeConfig([{role: NETWORK_ROLE.VOIP}, assignedRole])).toEqual(
      roleQuery({role: NETWORK_ROLE.INET, no: true}, {role: NETWORK_ROLE.VOIP}),
    );
  });

  it('warns and refuses removal of a plain role that is also assigned', () => {
    const warning = vi.fn();
    const plainInet = {role: NETWORK_ROLE.INET};
    const assignedInet = {role: NETWORK_ROLE.INET, ifor: 'Ipoe0'};
    const entity = new CapabilityEntity(
      createDto({}, {role: [plainInet, assignedInet, {role: NETWORK_ROLE.VOIP}]}),
      createContext(warning),
    );
    const field = entity.roles.own;
    const warningMessage =
      'Test0: RoleListField cannot remove role inet: the device would also remove the entry assigned by another interface';

    expect(field.setScalarList([NETWORK_ROLE.VOIP])).toEqual([]);
    expect(field.deleteOne(plainInet)).toEqual([]);
    expect(field.deleteOne({role: NETWORK_ROLE.VOIP})).toEqual(roleQuery({role: NETWORK_ROLE.VOIP, no: true}));
    expect(field.addOne({role: NETWORK_ROLE.IPTV})).toEqual(roleQuery({role: NETWORK_ROLE.IPTV}));
    expect(warning.mock.calls).toEqual([[warningMessage], [warningMessage]]);

    const assignedOnly = new RoleListField(new CapabilityEntity(createDto({}, {role: [assignedRole]})));

    expect(assignedOnly.addOne({role: assignedRole.role})).toEqual(roleQuery({role: assignedRole.role}));
  });
});

describe('mobile actions', () => {
  it('keeps valid action queries unchanged and rejects invalid values without logging a PIN', () => {
    const warning = vi.fn();
    const entity = new CapabilityEntity(createDto(), createContext(warning));

    expect(entity.mobile.makeSetPinCodeQueries('1234')).toEqual([{
      path: 'interface',
      data: {sim: {pin: '1234'}, name: 'Test0'},
      extractData: false,
    }]);
    expect(entity.mobile.makeUsbPowerCycleQueries(5)).toEqual([{
      path: 'interface',
      data: {usb: {'power-cycle': {pause: 5}}, name: 'Test0'},
      extractData: false,
    }]);
    expect(warning).not.toHaveBeenCalled();

    expect(entity.mobile.makeSetPinCodeQueries('')).toEqual([]);
    expect(entity.mobile.makeSetPinCodeQueries('   ')).toEqual([]);
    expect(entity.mobile.makeSetPinCodeQueries(1234 as unknown as string)).toEqual([]);
    expect(entity.mobile.makeUsbPowerCycleQueries(0)).toEqual([]);
    expect(entity.mobile.makeUsbPowerCycleQueries(-1)).toEqual([]);
    expect(entity.mobile.makeUsbPowerCycleQueries(Number.NaN)).toEqual([]);
    expect(entity.mobile.makeUsbPowerCycleQueries(Number.POSITIVE_INFINITY)).toEqual([]);
    expect(warning).toHaveBeenCalledTimes(7);
    expect(warning).toHaveBeenCalledWith(
      'Test0: SimMobile.makeSetPinCodeQueries requires the PIN as non-empty text',
    );
    expect(warning.mock.calls.flat().join(' ')).not.toContain('1234');
  });
});

describe('IPv6 live addresses', () => {
  it.each([
    ['empty text', ''],
    ['wrong object', {address: '2001:db8::1'}],
    ['null', null],
  ])('returns an empty list for non-list addresses (%s)', (_name, addresses) => {
    const entity = new CapabilityEntity(createDto({ipv6: {addresses}}));

    expect(entity.ipv6.getCurrentAddresses()).toEqual([]);
  });
});

describe('capability lookup', () => {
  it('finds exact classes by the matching property key', () => {
    const entity = new CapabilityEntity(createDto());

    expect(has(entity, ValueCapability)).toBe(true);
    expect(entity.get(ValueCapability)).toBe(entity.value);
    expect(entity.get(OtherValueCapability)).toBeUndefined();
  });

  it('does not find a capability stored under a different property name', () => {
    const entity = new MisnamedCapabilityEntity();

    expect(has(entity, ValueCapability)).toBe(false);
    expect(entity.get(ValueCapability)).toBeUndefined();
  });

  it('finds subclass capabilities by base class', () => {
    const entity = new CapabilityEntity(createDto());

    expect(has(entity, Roles)).toBe(true);
    expect(has(entity, InterlayerDeletable)).toBe(true);
    expect(has(entity, Mobile)).toBe(true);
  });

  it('reads the first object role owner and defaults missing or null values', () => {
    const missingRole = new CapabilityEntity(createDto());
    const stringRole = new CapabilityEntity(createDto({}, {role: ['inet']}));
    const nullOwner = new CapabilityEntity(createDto({}, {role: [{role: 'inet', ifor: null}]}));
    const laterOwner = new CapabilityEntity(
      createDto({}, {role: [{role: 'misc'}, {role: 'inet', ifor: 'Ipoe0'}]}),
    );
    const afterEmptyOwner = new CapabilityEntity(
      createDto({}, {role: [{role: 'misc', ifor: ''}, {role: 'inet', ifor: 'Ipoe0'}]}),
    );

    expect(missingRole.roles.readRoleOwnerName()).toBe('');
    expect(stringRole.roles.readRoleOwnerName()).toBe('');
    expect(nullOwner.roles.readRoleOwnerName()).toBe('');
    expect(laterOwner.roles.readRoleOwnerName()).toBe('Ipoe0');
    expect(afterEmptyOwner.roles.readRoleOwnerName()).toBe('Ipoe0');
  });

  it('registers capability and entity processors in order', () => {
    const dto = createDto({
      summary: {layer: {conf: 'running', link: 'pending', ctrl: 'running'}},
      details: {
        first: {layer: 'link', status: 'pending'},
        second: {layer: 'link', status: 'pending'},
      },
    });
    const entity = new CapabilityEntity(dto);

    expect(entity.getStatus().status).toBe(ENTITY_STATUS.FAIL_LINK);
  });

  it('works without a collection', () => {
    const entity = new CapabilityEntity(createDto());

    expect(entity.collection).toBeNull();
    expect(entity.getEntityByName('missing')).toBeNull();
    expect(entity.getStatus().status).toBe(ENTITY_STATUS.UNKNOWN);
    expect(entity.description.writeConfig(entity.description.readConfig())).toEqual([]);
  });
});
