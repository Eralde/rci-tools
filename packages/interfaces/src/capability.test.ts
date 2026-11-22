import {describe, expect, it} from 'vitest';
import {type ModelContext, createModelContext} from './context';
import {Capability, has} from './capability';
import {InterlayerDeletable, Roles} from './capabilities';
import {InterfaceEntity} from './entity/interface.entity';
import type {EntityDto} from './entity-model.types';
import {
  ENTITY_STATUS,
  type EntityStatusInfo,
  type LayerProcessor,
  type ProcessLayerArgument,
  STATUS_TYPE,
} from './entity-status';
import {Mobile, SimMobile} from './capabilities/mobile';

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
}

function createContext(): ModelContext {
  return createModelContext(
    () => ({
      mode: 'router',
      components: {},
      features: {},
      constants: {
        MASTER: 'WifiMaster0',
        WAN: 'WAN',
        WAN_DESCRIPTION: 'Provider',
        LAN_DESCRIPTION: 'Home network',
        GUEST: 'Guest',
        GUEST_DESCRIPTION: 'Guest network',
        INTERNAL_LTE_DESCRIPTION: 'Mobile connection',
      },
    }),
    {info: () => undefined, warning: () => undefined, error: () => undefined},
  );
}

function createDto(show: Record<string, unknown> = {}): EntityDto {
  return {
    sc: {},
    show: {id: 'Test0', type: 'Test', ...show},
    allIpoe: [],
    allIpvc: [],
  };
}

class CapabilityEntity extends InterfaceEntity {
  public readonly roles: PortRoles = this.use(new PortRoles(this, 'eth0'));
  public readonly lifecycle: InterlayerDeletable = this.use(new InterlayerDeletable(this, 'test'));
  public readonly mobile: SimMobile = this.use(new SimMobile(this));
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

    expect(entity.collection).toEqual([]);
    expect(entity.getEntityByName('missing')).toBeNull();
    expect(entity.getStatus().status).toBe(ENTITY_STATUS.UNKNOWN);
    expect(entity.description.writeConfig(entity.description.readConfig())).toEqual([]);
  });
});
