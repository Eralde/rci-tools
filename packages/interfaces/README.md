# `@rci-tools/interfaces`

TypeScript model for network interfaces returned by the Keenetic / Netcraze REST Core Interface. It turns device
responses into typed entity objects with fields, status, and capability objects.

## Install

Install the package with its core peer and RxJS for the core query API:

```sh
npm install @rci-tools/interfaces @rci-tools/core rxjs
```

`@rci-tools/interfaces` supports `@rci-tools/core` `^0.7.0` as a peer dependency.

## Quick start

Pass a configured [`RciManager`](https://github.com/Eralde/rci-tools/tree/master/packages/core#readme) and a
`RuntimeInput` built as described in [Runtime input](#runtime-input):

```typescript
import {firstValueFrom} from 'rxjs';
import type {RciManager} from '@rci-tools/core';
import {
  createEntityModel,
  fromResults,
  snapshotQueries,
  type RuntimeInput,
} from '@rci-tools/interfaces';

const readMac = async (rci: RciManager, runtime: RuntimeInput): Promise<string | undefined> => {
  // `rci` is a core RciManager: https://github.com/Eralde/rci-tools/tree/master/packages/core#readme
  // `runtime` comes from Runtime input.
  const model = createEntityModel({runtime: () => runtime});
  const queries = snapshotQueries(runtime);
  const replies = await firstValueFrom(rci.queue(queries));
  const results = Object.fromEntries(queries.map((query, index) => [query.key, replies[index]]));
  const collection = model.fromResponses(fromResults(results));

  return collection.get('GigabitEthernet0')?.getCurrentMac();
};
```

## Public API

Source paths in this README refer to the repository and are not included in the npm package.

The package root exports the explicit list in `src/index.ts`. It includes documented names, names imported by known
consumers, and types used by those public signatures. Helpers and implementation details stay internal. The runtime
export list and type surface are checked by `src/public-api.test.ts` and `src/public-api.test-d.ts`.

## Entity model

Each entity represents one interface. Common values such as `name`, `description`, `status`, and `collection` are
properties of `InterfaceEntity` and its subclasses. Configuration fields remain directly on the entity when specific to
that entity, such as `vlan.mac`.

### Runtime input

`RuntimeInput` is the current device context supplied by the host. Pass it to `snapshotQueries(runtime)` and provide it
to `createEntityModel({runtime: () => runtime})`; the model calls the provider when it needs runtime facts. It has three
fields:

- `mode`: device mode string; `isInRouterMode()` checks whether it is `'router'`.
- `components`: component names mapped to booleans. Component lookups lowercase the requested name; `dsl` and
  `usbdsl` select DSL behavior, and field requirements can check other component names.
- `features`: feature names mapped to booleans. Feature lookups use the requested name, such as `wpa3`.

The host builds this object from device data. The repository's `readRuntime()` and `toFlags()` are shown in the
[Node.js demo](https://github.com/Eralde/rci-tools/blob/master/examples/simple-nodejs-demo/src/vlan.demo.ts). It reads
the active mode from `show.system.mode` and comma-separated component and feature names from `show.version`
(`ndw.components` and `ndw.features`), mapping each name to `true`. The package does not export a runtime-input
builder. The model uses internal IDs `WifiMaster0` for the default 2.4 GHz Wi-Fi master and `Bridge0` for the home
segment.

Shared behavior is expressed through capabilities stored under their key:

| Capability                | Entity property | Examples                                        |
|---------------------------|-----------------|-------------------------------------------------|
| `Ipv4`                    | `ip`            | `address`, `mtu`, `dns`, `gateway`              |
| `Isp`                     | `isp`           | `global`, `getPriority()`, `isDefaultGateway()` |
| `Igmp`                    | `igmp`          | `upstream`, `downstream`                        |
| `Ipv6`                    | `ipv6`          | `address`, `prefix`, `dns`                      |
| `Roles`                   | `roles`         | `hasRole()`, `getRoles()`                       |
| `Wifi`                    | `wifi`          | `ssid`, encryption settings                     |
| `Mobile`                  | `mobile`        | APN, connection and modem information           |
| `DslLink`                 | `dsl`           | related DSL / IPVC operations                   |
| `Include`                 | `include`       | included entities and queries                   |
| `Deletable` / `Creatable` | `lifecycle`     | creation and deletion queries                   |

Not every entity has every capability. Use `has()` before accessing an optional capability.

### Traits

`InterfaceTrait` is a tag reported in the `traits` array of each interface in the `show interface` reply. In
`DeviceResponses`, it is at `show[<id>].traits` and stays on the entity as `dto.show.traits`. Tags describe what kinds
of interface it is, for example `'Ethernet'`, `'Ip'`, or `'Bridge'`. Core entity classes are selected from `show.type`
in `corePlugin`. Internally, `InterfaceEntity.getIp46Children()` and `getTypeInfo()` check `Ip46` and `Ip6`, while
`Ipv4AddressField` checks `EthernetIp` to choose between Ethernet and tunnel address write shapes.

An application can check a tag on an entity in a normal collection, or build a collection containing only entities
with a tag:

```typescript
import {
  createEntityModel,
  type DeviceResponses,
  type RuntimeInput,
} from '@rci-tools/interfaces';

declare const responses: DeviceResponses;
declare const runtime: RuntimeInput;

const model = createEntityModel({runtime: () => runtime});
const collection = model.fromResponses(responses);
export const hasIpv6 = collection.get('GigabitEthernet0')?.hasTrait('Ip6') ?? false;
export const wifiInterfaces = model.fromResponses(responses, {trait: 'Wifi'});
```

`fromResponses(..., {trait})` keeps only matching entities. Each entity's `deviceEntities` comes from its collection, so
relationship lookups can miss entities filtered out here, including `getIp46Children()`, role owners, `Include`, and
`IpoeEntity` port lookups. Capabilities are attached by the resolved entity class through `this.use(...)`; applications
check them with `has()`. Traits do not map to capability objects.

### Cellular mode

`Mobile.cellularMode` sets which cellular mode the modem may use through the RCI path `mobile.acq`. `CELLULAR_MODE`
supports `auto` (let the modem choose), `gsm` (2G), `umts` (3G), `lte` (LTE only), and `nr5g` (5G). This setting is
paired with `CELLULAR_STANDARD` and `Mobile.getCurrentStandard()`, which report the standard in use now, such as 2G
GPRS, 3G HSPA, 4G+, or 5G.

## Ports

`PortEntity.link` maps current speed to Mbps, link toggles to booleans, and `last-change` to seconds; unavailable or
unrecognized values are `null`. `medium` reports the active `'ethernet'` or `'sfp'` side, or `null` when a combo
transceiver state is unknown. `sfp` describes combo status and an inserted module; DDMI values are numeric °C, V, mA,
and dBm readings, with `null` for missing or unparseable readings. `InterfaceEntity.getCurrentMac()` returns the current
`show.mac` or an empty string when absent.

## Snapshot and reads

A collection is a snapshot: every entity comes from the replies used to build it, and nothing updates those entities
afterwards. Build a new collection for fresher state. Values returned only by a per-interface command are separate
reads and are never written into the collection. Each read is a pure object with `kind`, `query(target)`, and
`parse(reply, target)`. `kind` is `measurement` for values that change by themselves, or `static` for values that stay
the same until hardware or saved configuration changes.

| Read                               | Kind        | Target            |
|------------------------------------|-------------|-------------------|
| `interfaceStat`                    | measurement | `InterfaceTarget` |
| `interfaceRrd(attribute, detail?)` | measurement | `InterfaceTarget` |
| `portPhy`                          | static      | `PortEntity`      |

`InterfaceTarget` accepts an entity or a name-only object such as `{name: 'GigabitEthernet0/3'}`. `portPhy` is limited
to `PortEntity`. Parsers accept `unknown` replies without throwing on malformed input; `interfaceStat` accepts flat
replies, a `{stat: ...}` wrapper, or a reply keyed by interface name. Counter values are numbers or `null` when missing
or unparseable; it returns `null` when no counter fields are present. `interfaceRrd(attribute, detail)` queries
`show.interface.rrd` and returns a raw record for the consumer's RRD parser. `portPhy` queries
`show.interface.ethernet.capabilities` and returns the largest positive `mdi.phy[].speed` in Mbps, or `null` when no
speed is usable. This package does not parse RRD ticks.

New reads are admitted only when all three conditions hold: a real consumer needs the value, a device reply is saved as
a fixture or quoted in a test, and the subject is one interface. Commands about clients or hosts behind an interface,
actions, transport, caching, and derived values stay outside this package.

`readBatch` builds one query per target name and parses aligned replies into a `Map` keyed by interface name. Duplicate
names use the first target; missing or unusable replies remain visible as `problem` values. A `no-reply` means the
reply array was short, `device-error` means a top-level status entry reported an error, and `unrecognized` means the
parser could not use the reply. Failed results keep the raw reply; parsed values take precedence.

```typescript
import {firstValueFrom} from 'rxjs';
import {interfaceStat, readBatch} from '@rci-tools/interfaces';

const batch = readBatch(interfaceStat, collection.deviceEntities);
const replies = await firstValueFrom(rci.queue(batch.queries));
const stats = batch.parse(replies);

for (const entity of collection.deviceEntities) {
  const counters = stats.get(entity.name)?.value ?? null;
}
```

## Reading from a device

The [Quick start](#quick-start) shows this read flow through collection creation. `snapshotQueries(runtime)` returns
core-compatible queries annotated with stable result keys (`show`, `sc`, `ipoe`, and `ipvc`) and a read group.
It always includes `show.interface` with `details: "yes"` in the `live` group, so status processors receive per-layer
details (a host that builds its own query list must send the same argument), and `show.sc.interface` plus
`show.sc.interface.ipoe` in the `config` group; it adds `show.sc.interface.ipvc` for DSL devices. Send the returned
queries as a batch, key replies by each query's `key`, then pass them to `fromResults()` and `model.fromResponses()`.

The `live` group contains current link and status data and can be refreshed often; the `config` group contains saved
configuration and can be cached separately until the device's saved configuration changes. The host reads the groups
apart so it can refresh the `live` group each tick without re-reading config replies, which change only on a save. A
host can detect a save with `show last-change`; this package exposes no API for it.

If a host already reads these replies for other UI, reuse the same reply objects: `show.interface` → `show` (the
reused `show.interface` reply must come from a query sent with `details: "yes"`),
`show.sc.interface` → `sc`, `show.sc.interface.ipoe` → `ipoe`, and `show.sc.interface.ipvc` → `ipvc`. Pass them to
`fromResults()`; on refresh, pass its returned model input to `model.fromResponses()` again to get a new collection.
The model accepts deep-frozen replies and does not mutate them. See [Snapshot and reads](#snapshot-and-reads).

Use the standard write → save → re-read sequence: send entity write queries, send `system configuration save`, then
read again and build a new collection. `fromResponses()` reads configuration from `show sc interface`, so an unsaved
change is not visible there. The saved `show sc` values update at the save reply, so the re-read after that reply sees
the change.

## Checking and using capabilities

`has()` narrows an entity to the capability-bearing type. `With<>` names that narrowed type. `get()` returns the
capability or `undefined`; `instanceof` checks concrete entity and capability subclasses.

```typescript
import {has, Ipv4, Mobile, SimMobile, type InterfaceEntity, type With} from '@rci-tools/interfaces';

type Ipv4Entity = With<typeof Ipv4>;

export const getIpv4Address = (entity: InterfaceEntity): string | undefined => {
  if (!has(entity, Ipv4)) {
    return undefined;
  }

  return entity.ip.address.readConfig().address;
};

export const getIpv4Entities = (entities: InterfaceEntity[]): Ipv4Entity[] => {
  return entities.filter((entity) => has(entity, Ipv4));
};

export const getCapability = (entity: InterfaceEntity): Ipv4 | undefined => {
  return entity.get(Ipv4);
};

export const isSimMobile = (entity: InterfaceEntity): boolean => {
  return has(entity, Mobile) && entity.mobile instanceof SimMobile;
};
```

Use `instanceof` with an entity class when behavior depends on its concrete type, for example
`entity instanceof VlanEntity`.

## Creation and deletion

Entities that support manual creation or deletion expose lifecycle queries through `lifecycle`:

```typescript
const createQueries = vlan.lifecycle.makeCreationQueries();
const deleteQueries = vlan.lifecycle.makeDeletionQueries();
```

Entities created through an interlayer expose a static `creation` helper. Its `makeQueries()` method accepts the
configuration model for that interlayer:

```typescript
const ipoeQueries = IpoeEntity.creation.makeQueries(ipoeConfig);
const ipvcQueries = IpvcEntity.creation.makeQueries({config: ipvcConfig, parent: dslEntity});
const segmentQueries = SegmentEntity.creation.makeQueries(segmentConfig);
```

The entity's `lifecycle` capability is absent when that entity cannot be created or deleted through these operations.

## Interface collection

`model.fromResponses()` returns an `InterfaceCollection`. It preserves response order and provides `get(name)`,
`entities`, `deviceEntities`, `size`, and iteration. `get()` returns a device entity or `null`; drafts are visible in
`entities` and iteration, but not through `get()` or `deviceEntities`. Every entity built from responses points to the
same collection through `entity.collection`. The collection holds the `ctx`, `ipoe`, and `ipvc` data shared by those
entities, so that data does not get copied into each entity's DTO.

## Drafts

`collection.create()` returns a draft. Its read-only `entity.isDraft` property is `true`; entities from
`fromResponses()` are not drafts. Drafts remain in `collection.entities`, so consumers can include them in filters or
exclude them with `!entity.isDraft`. `collection.deviceEntities` contains only entities read from the device. Collection
lookups use that device-only set; name selection still counts drafts.

Do not use a draft after sending its requests. Read current state again with `fromResponses()`; a draft cannot be
converted to a saved entity in place. If requests were not sent or the device rejected them, remove the draft and its
draft descendants with `collection.discard(draft)`. It throws if passed an entity read from the device.

```typescript
const draft = collection.create(VlanEntity, {parent, index});
const queries = draft.lifecycle.makeCreationQueries();
try {
  await firstValueFrom(rci.execute(queries));
} catch (error) {
  collection.discard(draft);
  throw error;
}
```

## Requirements and availability

Fields can declare `requires` conditions using `feature()`, `component()`, `custom()`, or `unavailable()`. All listed
requirements must pass. `field.isAvailable()` reports the current result; `writeConfig()` and field helpers that build
queries return no write queries when the field is unavailable. `isp.global.isAvailable()` can be used to check whether
the global IP setting is available for an entity.

```typescript
import {StringField, feature} from '@rci-tools/interfaces';

const hostname = new StringField(entity, 'hostname', {requires: [feature('hostname')]});
if (hostname.isAvailable()) {
  hostname.writeConfig('router');
}
```

## Extending entities

The initialization rules in this section apply to consumer subclasses too. The package uses
`useDefineForClassFields: true`; a consumer's TypeScript configuration controls that setting for its own classes.

- Do not use parameter properties in entity constructors. Declare fields on the class and initialize them there.
- `InterfaceEntity` assigns its own state in its constructor. Initialize subclass state in field initializers; keep
  subclass constructors for registering status processors.
- If a subclass declares a constructor, accept `collection: InterfaceCollection | null` and pass all three arguments to
  `super(dto, ctx, collection)`. Interlayer-backed base classes read collection data during field initialization.
- Field initializers run in declaration order. They can read initialized base fields and earlier initialized fields on
  the same class.
- A capability or field constructor must not read other entity fields implicitly. Pass dependencies in its arguments,
  after those dependencies have been initialized; for example, construct `Isp` with `{ip: this.ip}`.

Use `KeyMismatches` and `AssertNever` to verify that each capability is stored under its declared key in your entity
union:

```typescript
import type {AssertNever, InterfaceEntityType, KeyMismatches} from '@rci-tools/interfaces';

type AppEntityType = InterfaceEntityType | AppVlanEntity;
export type AppEntityKeysCheck = AssertNever<KeyMismatches<AppEntityType>>;
```

The check reports a type error if a capability is placed under a different property name.

## Implementing `isIsp()` in an application

The package does not export `isIsp()`. An application can implement its own rule using capabilities, roles, and entity
classes:

```typescript
import {has, IpoeEntity, Isp, NETWORK_ROLE, type InterfaceEntity} from '@rci-tools/interfaces';

export const isIsp = (entity: InterfaceEntity): boolean => {
  if (!has(entity, Isp)) {
    return false;
  }

  if (entity instanceof IpoeEntity) {
    return true;
  }

  return entity.roles.hasRole(NETWORK_ROLE.INET) || entity.isp.global.isEnabled;
};
```

## Tests

Run `node_modules/.bin/vitest run` from `packages/interfaces`. Tests use focused inline replies or the typed loader in
`src/__fixtures__/loader.ts`; `src/__fixtures__/README.md` lists each shared fixture's purpose.
