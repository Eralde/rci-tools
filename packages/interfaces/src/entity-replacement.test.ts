import {describe, expect, it} from 'vitest';
import type {DeviceProfile} from './context';
import {corePlugin} from './core-plugin';
import {createEntityModel} from './entity-model';
import {BridgeEntity} from './entity/bridge.entity';
import {CommonEntity} from './entity/common.entity';
import {DslEntity} from './entity/dsl/dsl.entity';
import {GigabitEthernetEntity} from './entity/ethernet/gigabit-ethernet.entity';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import type {ModelPlugin} from './plugin.types';
import {replaceEntityClass} from './entity-replacement';

const runtime: DeviceProfile = {mode: 'router', components: {}, features: {}};

const modelFor = (plugins: ModelPlugin[] = []) => {
  return createEntityModel({runtime: () => runtime, plugins});
};

class AppDslEntity extends DslEntity {}

class AppVlanEntity extends VlanEntity {}

class OtherVlanEntity extends VlanEntity {}

class NextVlanEntity extends AppVlanEntity {}

class UnbuiltVlanEntity extends VlanEntity {}

class ReplacementUnbuiltVlanEntity extends UnbuiltVlanEntity {}

class PluginEntity extends CommonEntity {}

class FirstPluginEntity extends CommonEntity {}

class SecondPluginEntity extends CommonEntity {}

describe('replaceEntityClass', () => {
  it('throws when the class does not extend the base', () => {
    expect(() => replaceEntityClass(VlanEntity, BridgeEntity))
      .toThrow('replaceEntityClass: BridgeEntity does not extend VlanEntity');
    expect(() => replaceEntityClass(VlanEntity, VlanEntity))
      .toThrow('replaceEntityClass: VlanEntity does not extend VlanEntity');
  });
});

describe('entity model replacements', () => {
  it('builds the subclass on every DslEntity path', () => {
    const model = modelFor([{
      name: 'app-dsl',
      replace: [replaceEntityClass(DslEntity, AppDslEntity)],
    }]);
    const typeCollection = model.fromResponses({
      show: {
        dsl: {id: 'Dsl0', type: 'Dsl'},
        usbDsl: {id: 'UsbDsl0', type: 'UsbDsl'},
      },
      sc: {},
    });
    const rootCollection = model.fromResponses({
      show: {dsl: {id: 'Dsl0', type: 'Dsl'}},
      sc: {},
      ipvc: {Dsl0: {role: 'inet'}},
    });

    expect(typeCollection.get('Dsl0')).toBeInstanceOf(AppDslEntity);
    expect(typeCollection.get('UsbDsl0')).toBeInstanceOf(AppDslEntity);
    expect(rootCollection.get('Dsl0')).toBeInstanceOf(AppDslEntity);
  });

  it('applies a replacement to a plugin resolver class', () => {
    const model = modelFor([{
      name: 'app-vlan',
      entities: [{
        id: 'app:future-vlan',
        priority: 50,
        match: (dto) => dto.show['type'] === 'FutureVlan',
        ctor: VlanEntity,
      }],
      replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
    }]);
    const collection = model.fromResponses({
      show: {future: {id: 'FutureVlan0', type: 'FutureVlan'}},
      sc: {},
    });

    expect(collection.get('FutureVlan0')).toBeInstanceOf(AppVlanEntity);
  });

  it('follows replacement chains regardless of plugin order', () => {
    const model = modelFor([
      {name: 'next', replace: [replaceEntityClass(AppVlanEntity, NextVlanEntity)]},
      {name: 'first', replace: [replaceEntityClass(VlanEntity, AppVlanEntity)]},
    ]);
    const collection = model.fromResponses({
      show: {vlan: {id: 'Vlan1', type: 'Vlan'}},
      sc: {},
    });

    expect(collection.get('Vlan1')).toBeInstanceOf(NextVlanEntity);
  });
});

describe('entity model replacement errors', () => {
  it('throws when plugins replace the same class', () => {
    expect(() =>
      modelFor([
        {name: 'first', replace: [replaceEntityClass(VlanEntity, AppVlanEntity)]},
        {name: 'second', replace: [replaceEntityClass(VlanEntity, OtherVlanEntity)]},
      ])
    ).toThrow('model: plugins "first" and "second" both replace VlanEntity');

    expect(() =>
      modelFor([{
        name: 'duplicate',
        replace: [
          replaceEntityClass(VlanEntity, AppVlanEntity),
          replaceEntityClass(VlanEntity, OtherVlanEntity),
        ],
      }])
    ).toThrow('model: plugin "duplicate" replaces VlanEntity twice');
  });

  it('throws when a replacement was not made by replaceEntityClass()', () => {
    expect(() => modelFor([{name: 'forged', replace: [{} as never]}]))
      .toThrow('model: plugin "forged" has a replace item not made by replaceEntityClass()');
  });

  it('throws when no resolver or replacement builds the replaced class', () => {
    expect(() =>
      modelFor([{
        name: 'orphan',
        replace: [replaceEntityClass(UnbuiltVlanEntity, ReplacementUnbuiltVlanEntity)],
      }])
    ).toThrow(
      'model: plugin "orphan" replaces UnbuiltVlanEntity, but no resolver or replacement builds it',
    );
  });
});

describe('plugin resolver ordering', () => {
  it('builds core classes before plugin resolvers and gives unclaimed types to the plugin', () => {
    const model = modelFor([{
      name: 'catch-all',
      entities: [{
        id: 'app:catch-all',
        priority: 99,
        match: () => true,
        ctor: PluginEntity,
      }],
    }]);
    const collection = model.fromResponses({
      show: {
        ethernet: {id: 'GigabitEthernet0', type: 'GigabitEthernet'},
        unknown: {id: 'SomeFuture0', type: 'SomeFuture'},
      },
      sc: {},
    });

    expect(collection.get('GigabitEthernet0')).toBeInstanceOf(GigabitEthernetEntity);
    expect(collection.get('SomeFuture0')).toBeInstanceOf(PluginEntity);
  });

  it('keeps plugin resolver id replacement behavior', () => {
    const model = modelFor([
      {
        name: 'first',
        entities: [{
          id: 'app:future',
          priority: 50,
          match: () => true,
          ctor: FirstPluginEntity,
        }],
      },
      {
        name: 'second',
        entities: [{
          id: 'app:future',
          priority: 50,
          match: () => true,
          ctor: SecondPluginEntity,
        }],
      },
    ]);
    const collection = model.fromResponses({
      show: {future: {id: 'SomeFuture0', type: 'SomeFuture'}},
      sc: {},
    });

    expect(collection.get('SomeFuture0')).toBeInstanceOf(SecondPluginEntity);
  });
});

describe('plugin resolver validation', () => {
  it('throws on plugin priorities outside 1–99 and on core resolver ids', () => {
    for (const priority of [0, 100, 150, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        modelFor([{
          name: 'app',
          entities: [{id: 'app:resolver', priority, match: () => false, ctor: CommonEntity}],
        }])
      ).toThrow(
        `model: resolver "app:resolver" of plugin "app" has priority ${priority}; plugin resolvers use 1–99`,
      );
    }

    expect(() =>
      modelFor([{
        name: 'app',
        entities: [{id: 'core:type:Vlan', priority: 50, match: () => false, ctor: CommonEntity}],
      }])
    ).toThrow('model: resolver id "core:type:Vlan" of plugin "app" is reserved');
  });
});

describe('core plugin priorities', () => {
  it('keeps core resolvers at 100 and above and the fallback at 0', () => {
    const resolvers = corePlugin.entities ?? [];
    const fallback = resolvers.find((resolver) => resolver.id === 'core:common');
    const coreSpecificResolvers = resolvers.filter((resolver) => resolver.id !== 'core:common');

    expect(fallback?.priority).toBe(0);
    expect(coreSpecificResolvers.length).toBeGreaterThan(0);
    expect(coreSpecificResolvers.every((resolver) => resolver.priority >= 100)).toBe(true);
  });
});

describe('collection replacements', () => {
  it('builds the replacement when create() receives the base class', () => {
    const model = modelFor([{
      name: 'app-vlan',
      replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
    }]);
    const collection = model.fromResponses({show: {}, sc: {}});
    const draft = collection.create(VlanEntity);

    expect(draft).toBeInstanceOf(AppVlanEntity);
    expect(draft.isDraft).toBe(true);
    expect(draft.name).toBe('Vlan1');
  });
});
