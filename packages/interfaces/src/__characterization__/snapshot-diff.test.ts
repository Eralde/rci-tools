import {describe, expect, it} from 'vitest';
import {type SnapshotTree, checkExpected, diffSnapshots, sortKeysDeep} from './snapshot-diff';

describe('diffSnapshots', () => {
  it('reports added, removed, and changed probes but ignores key order', () => {
    const base: SnapshotTree = {
      ethernet: {
        VlanEntity: {
          Vlan1: {
            unchanged: {z: 1, a: 2},
            changed: 1,
            removed: true,
          },
        },
      },
    };
    const next: SnapshotTree = {
      ethernet: {
        VlanEntity: {
          Vlan1: {
            added: [],
            changed: 2,
            unchanged: {a: 2, z: 1},
          },
        },
      },
    };

    expect(diffSnapshots(base, next)).toEqual([
      {op: '+', path: ['ethernet', 'VlanEntity', 'Vlan1', 'added'], after: []},
      {op: '~', path: ['ethernet', 'VlanEntity', 'Vlan1', 'changed'], before: 1, after: 2},
      {op: '-', path: ['ethernet', 'VlanEntity', 'Vlan1', 'removed'], before: true},
    ]);
  });
});

describe('checkExpected', () => {
  it('matches wildcard probe paths and expected JSON values', () => {
    const changes = diffSnapshots({}, {
      ethernet: {Vlan: {Vlan1: {'ip.mtu.readConfig': []}}},
    });

    expect(checkExpected(changes, '+ * :: Vlan :: * :: ip.mtu.* => []')).toEqual([]);
    expect(checkExpected(changes, '+ * :: Vlan :: * :: ip.mtu.* => [{"value":1}]')).not.toEqual([]);
  });

  it('matches renamed probes only when old and new values are equal', () => {
    const base: SnapshotTree = {ethernet: {VlanEntity: {Vlan1: {old: {id: 1}}}}};
    const equal: SnapshotTree = {ethernet: {VlanEntity: {Vlan1: {new: {id: 1}}}}};
    const changed: SnapshotTree = {ethernet: {VlanEntity: {Vlan1: {new: {id: 2}}}}};
    const expectation = 'R ethernet :: VlanEntity :: Vlan1 :: old -> new';

    expect(checkExpected(diffSnapshots(base, equal), expectation)).toEqual([]);
    expect(checkExpected(diffSnapshots(base, changed), expectation)).not.toEqual([]);
  });

  it('reports unused expectations and changes without expectations', () => {
    const changes = diffSnapshots({}, {ethernet: {VlanEntity: {Vlan1: {added: 1}}}});

    expect(checkExpected(changes, '+ ethernet :: VlanEntity :: Vlan1 :: missing')).not.toEqual([]);
    expect(checkExpected(changes, '')).not.toEqual([]);
  });
});

describe('sortKeysDeep', () => {
  it('sorts object keys recursively and preserves arrays', () => {
    const sorted = sortKeysDeep({b: 1, a: {d: 1, c: [{f: 1, ['e']: 2}]}}) as Record<string, unknown>;
    const nested = sorted['a'] as Record<string, unknown>;
    const arrayItem = (nested['c'] as Array<Record<string, unknown>>)[0];

    expect(Object.keys(sorted)).toEqual(['a', 'b']);
    expect(Object.keys(nested)).toEqual(['c', 'd']);
    expect(Object.keys(arrayItem ?? {})).toEqual(['e', 'f']);
  });
});
