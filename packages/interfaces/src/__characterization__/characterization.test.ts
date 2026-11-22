import {describe, expect, it, vi} from 'vitest';
import {VlanEntity} from '../entity/ethernet/vlan.entity';
import {
  ConfLayerProcessor,
  DslProcessor,
  EthernetProcessor,
  Ipv4LayerProcessor,
  MobileProcessor,
  PppProcessor,
  UsbProcessor,
  WifiProcessor,
} from '../entity-status/layer-processor';
import type {LayerProcessor} from '../entity-status/status.types';
import {CONCRETE_CLASSES} from './classes';
import {type ClassProbes, buildScenario, runProbes} from './harness';
import {ALL_PROBES, SCENARIOS} from './probes';
import {serialize} from './serialize';
import {sortKeysDeep} from './snapshot-diff';

function required<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error('Expected characterization fixture value');
  }

  return value;
}

describe('serialize', () => {
  it('marks undefined, replaces entities by name, calls l10n functions, sorts keys', () => {
    const vlan = required(buildScenario('ethernet').find((entity) => entity.name === 'GigabitEthernet0/Vlan1'));

    expect(serialize({b: undefined, a: vlan, f: (lang: string) => lang}))
      .toEqual({a: {$entity: 'GigabitEthernet0/Vlan1'}, b: {$undefined: true}, f: {$fn: 'en'}});
    expect(Object.keys(serialize({b: 1, a: 2}) as object)).toEqual(['a', 'b']);
  });

  it('captures localization function errors', () => {
    expect(serialize(() => {
      throw new Error('translation failed');
    })).toEqual({$fn: {$throws: 'translation failed'}});
  });
});

describe('runProbes', () => {
  it('records a throwing probe', () => {
    const result = runProbes(['ethernet'], [{
      ctor: VlanEntity,
      entity: () => ({boom: () => {
        throw new Error('x');
      }}),
    }]);

    expect(result['ethernet']?.['VlanEntity']?.['GigabitEthernet0/Vlan1']?.['boom']).toEqual({$throws: 'x'});
  });

  it('isolates probes from each other (fresh collection per probe)', () => {
    const probes: ClassProbes[] = [{
      ctor: VlanEntity,
      entity: () => ({
        a_delete: (entity) => (entity as VlanEntity).ip.dns.deleteAll(),
        b_read: (entity) => (entity as VlanEntity).ip.dns.getScalarList(),
      }),
    }];
    const originalEntity = buildScenario('ethernet').find((entity) => entity.name === 'GigabitEthernet0/Vlan1');

    if (!(originalEntity instanceof VlanEntity)) {
      throw new Error('Ethernet fixture is missing VlanEntity');
    }

    const original = originalEntity.ip.dns.getScalarList();
    const forward = required(
      required(required(runProbes(['ethernet'], probes)['ethernet'])['VlanEntity'])[
        'GigabitEthernet0/Vlan1'
      ],
    );
    const backward = required(
      required(
        required(runProbes(['ethernet'], probes, {reverse: true})['ethernet'])[
          'VlanEntity'
        ],
      )['GigabitEthernet0/Vlan1'],
    );

    expect(original.length).toBe(2);
    expect(forward['b_read']).toEqual(original);
    expect(backward).toEqual(forward);
  });

  it('does not depend on probe order', () => {
    expect(runProbes(SCENARIOS, ALL_PROBES, {reverse: true})).toEqual(runProbes(SCENARIOS, ALL_PROBES));
  });
});

describe('characterization snapshots', () => {
  it('entities have no isIsp/findIspTunnel', () => {
    const offenders = SCENARIOS.flatMap((scenario) => buildScenario(scenario))
      .filter((entity) => 'isIsp' in entity || 'findIspTunnel' in entity)
      .map((entity) => entity.name);

    expect(offenders).toEqual([]);
  });

  it('matches one file per scenario and class', async () => {
    const result = runProbes(SCENARIOS, ALL_PROBES);

    for (const scenario of SCENARIOS) {
      for (const [className, classResult] of Object.entries(result[scenario] ?? {})) {
        const snapshot = `${JSON.stringify(sortKeysDeep(classResult), null, 2)}\n`;

        await expect(snapshot).toMatchFileSnapshot(`./__snapshots__/${scenario}/${className}.json`);
      }
    }
  });

  it('covers every concrete class', () => {
    const result = runProbes(SCENARIOS, ALL_PROBES);
    const covered = new Set(
      Object.values(result).flatMap((byClass) =>
        Object.keys(byClass)
          .filter((cls) => Object.keys(required(byClass[cls])).some((key) => key !== '$static'))
      ),
    );
    const missing = CONCRETE_CLASSES.map((c) => c.name).filter((name) => !covered.has(name));

    expect(missing).toEqual([]);
  });

  it('drives every status processor to a status', () => {
    const processors = [
      ConfLayerProcessor,
      DslProcessor,
      EthernetProcessor,
      Ipv4LayerProcessor,
      MobileProcessor,
      PppProcessor,
      UsbProcessor,
      WifiProcessor,
    ];
    const hits = new Set<string>();
    const spies = processors.map((P) => {
      const original = P.prototype.processLayer;

      return vi.spyOn(P.prototype, 'processLayer').mockImplementation(function(this: LayerProcessor, arg) {
        const status = original.call(this, arg);

        if (status) {
          hits.add(P.name);
        }

        return status;
      });
    });

    try {
      runProbes(SCENARIOS, ALL_PROBES);
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }

    expect(processors.map((P) => P.name).filter((name) => !hits.has(name))).toEqual([]);
  });
});
