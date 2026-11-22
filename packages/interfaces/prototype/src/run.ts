// Runs the variant A prototype on real device data and compares it with the current (ts-mixer) code.
//
// Usage: npx tsx --tsconfig prototype/tsconfig.json prototype/src/run.ts [source]
//   source — device URL (default http://192.168.1.1, read-only `show` requests)
//            or a directory with saved responses (show_interface.json, show_sc_interface.json, show_sc_interface_ipoe.json)
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createEntityModel} from '@old';
import {InterfaceEntity, has} from './core';
import {Deletable, Ipv4, Roles} from './capabilities';
import {OtherEntity, PortEntity, VlanEntity, buildCollection} from './entities';

class BadEntity extends InterfaceEntity {
  public readonly ipv4 = this.use(new Ipv4(this));
}

type Responses = {show: Record<string, any>; sc: Record<string, any>; ipoe: Record<string, any>};

const SOURCES = {
  show: 'show/interface',
  sc: 'show/sc/interface',
  ipoe: 'show/sc/interface/ipoe',
} as const;

const parse = (text: string): Record<string, any> => text.trim() ? JSON.parse(text) : {};

const loadResponses = async (source: string): Promise<Responses> => {
  const entries = await Promise.all(
    Object.entries(SOURCES).map(async ([key, path]) => {
      if (/^https?:\/\//.test(source)) {
        const response = await fetch(`${source.replace(/\/$/, '')}/rci/${path}`);

        if (!response.ok) {
          throw new Error(`GET /rci/${path}: HTTP ${response.status}`);
        }

        return [key, parse(await response.text())] as const;
      }

      const file = join(source, `${path.replace(/\//g, '_')}.json`);

      return [key, existsSync(file) ? parse(readFileSync(file, 'utf8')) : {}] as const;
    }),
  );

  return Object.fromEntries(entries) as Responses;
};

const main = async (): Promise<void> => {
  const source = process.argv[2] ?? 'http://192.168.1.1';
  const responses = await loadResponses(source);

  const runtime = {mode: 'router', components: {}, features: {}, constants: {}} as any;
  const model = createEntityModel({runtime: () => runtime});
  const oldCollection = model.fromResponses(responses);
  const collection = buildCollection(model.toDtoList(responses));

  console.log(`source: ${source}; ${collection.length} interfaces\n`);

  const results: Array<[string, boolean, string?]> = [];
  const check = (name: string, ok: boolean, detail?: string) =>
    results.push(detail === undefined ? [name, ok] : [name, ok, detail]);
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  const vlans = collection.filter((e): e is VlanEntity => e instanceof VlanEntity);
  const ports = collection.filter((e): e is PortEntity => e instanceof PortEntity);
  const vlan = vlans[0];

  // 1. fields and capabilities point at the real entity
  if (vlan) {
    check(
      'field.entity === entity (description, mtu)',
      (vlan.description as any).entity === vlan && (vlan.mtu as any).entity === vlan,
    );
    check(
      'capability.entity === entity (ip, roles)',
      (vlan.ip as any).entity === vlan && (vlan.roles as any).entity === vlan,
    );
  } else {
    check('device has a Vlan interface', false, 'some checks need at least one Vlan');
  }

  // 2. has(): exact class, subclass (PortRoles via Roles), inherited capability (Creatable via Deletable)
  check('has(port, Roles) with PortRoles', ports.length > 0 && ports.every((p) => has(p, Roles)));
  if (vlan) {
    check('has(vlan, Deletable) with Creatable', has(vlan, Deletable));
    check('property with different name: has(Ipv4) is false', !has(new BadEntity(vlan.dto), Ipv4));
  }
  check('has(other, Roles) is false', collection.filter((e) => e instanceof OtherEntity).every((e) => !has(e, Roles)));

  const withRoles = collection.filter((e) => has(e, Roles));
  const withIpAndRoles = collection.filter((e) => has(e, Ipv4) && has(e, Roles));
  check(
    'filter by capability',
    withRoles.length === vlans.length + ports.length,
    `${withRoles.length} with roles, ${withIpAndRoles.length} with ip+roles`,
  );

  // 3. parity with the current (ts-mixer) implementation
  const oldByName = new Map(oldCollection.map((e: any) => [e.name, e]));
  const parity: string[] = [];

  for (const e of [...vlans, ...ports]) {
    const old = oldByName.get(e.name);

    if (!old) {
      parity.push(`${e.name}: missing in old`);
      continue;
    }

    const pairs: Array<[string, unknown, unknown]> = [
      ['description.readConfig', e.description.readConfig(), old.description.readConfig()],
      [
        'description.writeConfig(same)',
        e.description.writeConfig(e.description.readConfig()),
        old.description.writeConfig(old.description.readConfig()),
      ],
      ['description.writeConfig(new)', e.description.writeConfig('proto'), old.description.writeConfig('proto')],
      ['roles.getRoles', e.roles.getRoles(), old.getRoles()],
      ['roles.hasRole(inet)', e.roles.hasRole('inet'), old.hasRole('inet')],
      ['roles.getRoleOwner', e.roles.getRoleOwner()?.name ?? null, old.getRoleOwner()?.name ?? null],
    ];

    if (e instanceof VlanEntity) {
      pairs.push(
        ['mtu.readConfig', e.mtu.readConfig(), old.mtu.readConfig()],
        ['mtu.writeConfig(new)', e.mtu.writeConfig('1400'), old.mtu.writeConfig('1400')],
        ['ip.getCurrentAddress', e.ip.getCurrentAddress(), old.getCurrentAddress()],
        ['ip.getCurrentMask', e.ip.getCurrentMask(), old.getCurrentMask()],
        ['ip.hasConflictWith', e.ip.hasConflictWith()?.name ?? null, old.hasConflictWith()?.name ?? null],
        ['lifecycle.makeDeletionQueries', e.lifecycle.makeDeletionQueries(), old.makeDeletionQueries()],
        ['lifecycle.makeCreationQueries', e.lifecycle.makeCreationQueries(), old.makeInsertionQueries()],
      );
    }

    for (const [what, a, b] of pairs) {
      if (!same(a, b)) {
        parity.push(`${e.name} ${what}: new=${JSON.stringify(a)} old=${JSON.stringify(b)}`);
      }
    }
  }

  check(
    `parity with ts-mixer code (${vlans.length} Vlan, ${ports.length} Port)`,
    parity.length === 0,
    parity.join('\n    '),
  );

  // 4. processors registered through use()
  if (vlan) {
    check(
      'vlan processors',
      same(vlan.getProcessors(), ['ConfLayerProcessor', 'Ipv4LayerProcessor', 'EthernetProcessor']),
      JSON.stringify(vlan.getProcessors()),
    );
  }

  for (const [name, ok, detail] of results) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `\n    ${detail}` : ''}`);
  }

  process.exitCode = results.every(([, ok]) => ok) ? 0 : 1;
};

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
