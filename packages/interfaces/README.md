**English** | [Русский](README.ru.md)

# `@rci-tools/interfaces`

A TypeScript library for working with network interfaces of Keenetic / Netcraze
devices through the REST Core Interface. It turns device API replies into typed
entities.

## Install

Install the package together with its peer dependency `@rci-tools/core`
and `rxjs` for API queries:

```sh
npm install @rci-tools/interfaces @rci-tools/core rxjs
```

<a name="quick-start"></a>

## Quick start

Pass a configured [`RciManager`](https://github.com/Eralde/rci-tools/tree/master/packages/core#readme) and a `DeviceProfile` built as described
in [Device profile](#device-profile):

```typescript
import { firstValueFrom } from "rxjs";
import type { RciManager } from "@rci-tools/core";
import {
    createEntityModel,
    fromResults,
    snapshotQueries,
    type DeviceProfile,
} from "@rci-tools/interfaces";

const readMac = async (
    rci: RciManager,
    runtime: DeviceProfile,
): Promise<string | undefined> => {
    // `rci` is a core RciManager: https://github.com/Eralde/rci-tools/tree/master/packages/core#readme
    // `runtime` comes from the device profile.
    const model = createEntityModel({ runtime: () => runtime });
    const queries = snapshotQueries(runtime);
    const replies = await firstValueFrom(rci.queue(queries));
    const results = Object.fromEntries(
        queries.map((query, index) => [query.key, replies[index]]),
    );
    const collection = model.fromResponses(fromResults(results));

    return collection.get("GigabitEthernet0")?.getCurrentMac();
};
```

## Public API

Source paths in this README refer to the repository and are not included
in the npm package.

The package root exports an explicit list of names from `src/index.ts`.
It includes names described in the documentation, names used by known consumers,
and names that appear in public type signatures. Helpers and implementation
details stay internal. The runtime export list and the type API are checked
by `src/public-api.test.ts` and `src/public-api.test-d.ts`.

## Interface model

Each entity in a collection represents one network interface on the device.
Properties common to all interfaces, such as `name`, `description`, `status`,
and `collection`, live in `InterfaceEntity` and its subclasses. Settings
specific to an entity stay on the entity itself, for example `vlan.mac`.

Resolver priority decides which class is built. Current built-in types have
priority 100 or higher, so use `replaceEntityClass()` to customize them. Built-in
types added later use a priority between 0 and 1: a matching plugin rule wins,
and without one the package class is used.

<a name="device-profile"></a>

### Device profile

`DeviceProfile` is data about the device that the application using the library
passes to it. Pass a `DeviceProfile` to `snapshotQueries(runtime)`
and to `createEntityModel({runtime: () => runtime})`; the model asks for fresh
data when it needs it. The object has three fields:

- `mode`: the device's current operating mode; `isInRouterMode()` checks whether
  it equals `'router'`
- `components`: component names mapped to booleans. Lookups lowercase the name
- `features`: names of the device's hardware features mapped to booleans.
  Lookups use the name as given, for example `wpa3`

The application builds this object from device data. Examples of `readRuntime()`
and `toFlags()` are in the [Node.js demo](https://github.com/Eralde/rci-tools/blob/master/examples/simple-nodejs-demo/src/vlan.demo.ts). The demo reads the current mode
from `show.system.mode` and the comma-separated lists of components and hardware
features from `show.version` (`ndw.components` and `ndw.features`), and maps
each name to `true`. The package does not export a function that builds a
`DeviceProfile`. The model uses the internal IDs `WifiMaster0` for the main 2.4
GHz Wi-Fi radio and `Bridge0` for the home segment.

Shared behavior is provided by capabilities stored under their key:

| Capability                | Entity property | Examples                                        |
| ------------------------- | --------------- | ----------------------------------------------- |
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
| `Wireguard`               | `wireguard`     | `publicKey`, `listenPort`, `peers`              |

Not every entity has every capability. Use `has()` before accessing an optional
capability.

`Isp` requires `Ipv4`. On `CommonEntity` (unmodelled types such as `MwsMobile`),
`isp` exists only when the device reports the `Ip` trait for the interface;
check it with `has()`. `isp` does not mean that the interface is an internet
connection: `isp.global.isEnabled` says that.

For `type: 'Wireguard'`, the model builds `WireguardEntity`. It keeps `roles`,
`ip`, `isp`, `igmp` and `lifecycle` from `CommonEntity` and adds `ipv6`, a
writable `ip.mtu` and the `wireguard` capability. `wireguard.publicKey` reads
the public key. `wireguard.listenPort` is a field for the saved port;
`wireguard.getCurrentListenPort()` returns the live port. `wireguard.peers`
joins the live peer list from `show interface` with the saved peer settings
from `show sc interface` by key. Each peer has `publicKey`, `name` (live
description, then saved comment; `null` when empty), `endpoint` (configured
`host:port` from settings), `online`, `enabled`, `rxBytes`, `txBytes`,
`keepalive` (seconds, from settings), `allowedAddresses` (mask is dotted for
IPv4 and a prefix length for IPv6), `via` and `hasSharedKey`. A peer present in
only one reply has `null` for fields from the missing side. `hasSharedKey` is
only a boolean; the capability does not return the key (the saved reply still
holds it in `entity.dto.sc`). `isp` keeps the type `Isp | undefined` and is
present only with the `Ip` trait.

```typescript
import { WireguardEntity } from "@rci-tools/interfaces";

const vpn = collection.get("Wireguard0");

if (vpn instanceof WireguardEntity) {
    for (const peer of vpn.wireguard.peers) {
        console.log(peer.name, peer.online, peer.rxBytes, peer.txBytes);
    }
}
```

### Traits

`InterfaceTrait` is a trait from the `traits` array of each interface
in the `show interface` reply. In `DeviceResponses` it is at `show[<id>].traits`,
and it stays on the entity as `dto.show.traits`. Traits describe the kind
of interface, for example `'Ethernet'`, `'Ip'`, or `'Bridge'`.

Traits do not affect which entity class is chosen: the class is chosen
by `show.type` (see [Working with a collection](#snapshot-and-reads)). Traits are useful when you need
to check a property of an interface regardless of its class: for example,
interfaces of different classes can have the `Ip6` trait if IPv6 runs on them.

An application can check a trait on an entity of a normal collection, or build
a collection containing only entities that have a given trait:

```typescript
import {
    createEntityModel,
    type DeviceResponses,
    type DeviceProfile,
} from "@rci-tools/interfaces";

declare const responses: DeviceResponses;
declare const runtime: DeviceProfile;

const model = createEntityModel({ runtime: () => runtime });
const collection = model.fromResponses(responses);

export const hasIpv6 = collection.get("GigabitEthernet0")?.hasTrait("Ip6") ?? false;
export const wifiInterfaces = model.fromResponses(responses, { trait: "Wifi" });
```

`fromResponses(..., {trait})` keeps only matching entities. Each entity's
`deviceEntities` comes from its collection, so relationship lookups can miss
entities filtered out here. This applies to `getIp46Children()`, role owners,
`Include`, and port lookups in `IpoeEntity`.

Traits are not related to capabilities: capabilities are set by the entity class,
and you check them with `has()`.

<a name="reading-from-a-device"></a>

## Reading data from a device

The [Quick start](#quick-start) shows how to build a collection from a device API reply.
`snapshotQueries(runtime)` returns core-compatible queries; each has a result
key (`key`) and a group (`group`). Send the queries as one batch, match
the replies by `key`, and pass them to `fromResults()` and `model.fromResponses()`.
If the application already reads these replies for another part of the UI, pass
the same objects under the same keys:

| Key    | Group    | Reply                                  |
| ------ | -------- | -------------------------------------- |
| `show` | `live`   | `show.interface` with `details: "yes"` |
| `sc`   | `config` | `show.sc.interface`                    |
| `ipoe` | `config` | `show.sc.interface.ipoe`               |
| `ipvc` | `config` | `show.sc.interface.ipvc` (DSL only)    |

`details: "yes"` is needed so that status processors get per-layer details;
an application that builds its own query list must send the same argument.

The `live` group holds the current link and status state; it can be refreshed often.
The `config` group holds the saved configuration; it can be cached until
the device configuration changes next.

The model only reads the replies passed to it and does not modify them. So
the same reply objects can be passed to several models or used in other parts
of the application; they can be frozen in advance (`Object.freeze`), including
recursively.

How `show.sc.*` differs from `show.rc.*` and from `GET rci/...` is described
in the [Reading configuration via POST requests](https://github.com/Eralde/rci-tools/blob/master/docs/RCI_API.md#32-reading-configuration-via-post-requests) section of the RCI API documentation.

## The `InterfaceCollection` object

`model.fromResponses()` returns an `InterfaceCollection`. It preserves the reply
order and provides `get(name)`, `entities`, `deviceEntities`, `size`,
and an iterator. `get()` returns a device entity or `null`; drafts (entities
that do not exist on the device yet) are in `entities` and the iterator, but
not in `get()` or `deviceEntities`. Every entity built from replies has the same
collection in `entity.collection`. The collection holds the `ctx`, `ipoe`,
and `ipvc` data shared by the entities, so it does not need to be copied
into each entity's DTO.

<a name="snapshot-and-reads"></a>

## Working with a collection

A collection is a "snapshot" of the device's network interfaces: each entity
is built from the replies passed when the collection was created. The model
chooses the entity class by the `type` field of the `show.interface` reply:
for example, `Vlan` gets `VlanEntity`, `PPPoE` gets `PppoeEntity`,
`Wireguard` gets `WireguardEntity`, and an unknown type gets `CommonEntity`
(with `ip`, and with `isp` when the
reply has the `Ip` trait). Interfaces configured through
an interlayer (`ipoe`, `ipvc`) and segments (`iseg`) are recognized
from the `show.sc.*` replies before the type is checked. How to add your own
selection rules is described in [Plugins and extending `EntityModel`](#plugins).

The value of building a complete interface collection is that relationships
between different interfaces are fairly easy to find in it (and every element
of the collection can be handled the same way). For example, an entity finds
the interfaces related to it in its own collection:

```typescript
import { IpoeEntity, PppoeEntity, SegmentEntity } from "@rci-tools/interfaces";

for (const entity of collection.deviceEntities) {
    if (entity instanceof PppoeEntity) {
        // The interface the PPPoE tunnel runs over.
        const via = entity.getViaEntity();
    }

    if (entity instanceof IpoeEntity) {
        // The port assigned to this internet connection.
        const inetPort = entity.getInetPort();
    }
}

const home = collection.get("Bridge0");

if (home instanceof SegmentEntity) {
    // Wi-Fi access points included in the home segment.
    const accessPoints = home.getAccessPoints();
}
```

The work cycle with a collection looks like this:

- read API data and build a collection
- build queries that change settings, create or delete entities through entity
  methods
- send the queries to the device and save the configuration
  (`system configuration save`)
- read API data again and build an updated collection

Without the save, changes do not reach the new collection: `fromResponses()`
reads settings from `show sc interface`, and that data is updated only when
the configuration is saved.

## Entity drafts

`collection.create()` returns a draft of a new entity. It accepts the package's
creatable entity classes and registered application entity classes that have a
static `DEVICE_TYPE` and a creatable `lifecycle`; a class without `DEVICE_TYPE`
or with a `lifecycle` that has no `makeCreationQueries()` is rejected. Its
`entity.isDraft` property is `true`; entities from `fromResponses()` are not
drafts. Drafts stay in `collection.entities`; if needed, you can filter them by
the `entity.isDraft` property. `collection.deviceEntities` contains only entities
read from the device.
Lookup methods (`get()`, `getEntityByName()`) and relationship lookups only look
in this list, so they will not find a draft. At the same time,
`collection.create()` picks the name of a new draft taking existing drafts
into account, so two drafts never get the same name.

Do not use a draft after sending the queries that create it: get fresh data
from the device and build a new collection; a draft cannot be turned
into a saved entity in the old collection instance. If the creation queries were
not sent or the device rejected them, remove the draft and its child drafts
with `collection.discard(draft)`. The `discard` method throws if passed
an entity read from the device.

```typescript
const draft = collection.create(VlanEntity, { parent, index });
const queries = draft.lifecycle.makeCreationQueries();
try {
    await firstValueFrom(rci.execute(queries));
} catch (error) {
    collection.discard(draft);
    throw error;
}
```

### Creating and deleting entities

Entities that can be created or deleted manually provide lifecycle queries
through `lifecycle`:

```typescript
const createQueries = vlan.lifecycle.makeCreationQueries();
const deleteQueries = vlan.lifecycle.makeDeletionQueries();
```

Entities configured through an interlayer (for example, `rci/interface/ipoe` <->
`interface.ipoe`) provide a static `creation` property. Its `makeQueries()`
method accepts the settings model of that interface:

```typescript
const ipoeQueries = IpoeEntity.creation.makeQueries(ipoeConfig);
const ipvcQueries = IpvcEntity.creation.makeQueries({
    config: ipvcConfig,
    parent: dslEntity,
});
const segmentQueries = SegmentEntity.creation.makeQueries(segmentConfig);
```

An entity has no `lifecycle` object if it cannot be created or deleted through
these operations.

### Checking and using capabilities

`has()` narrows the general "collection element" type (`InterfaceEntity`)
to a type that implements the required capability. `With<>` names that type.
`get()` returns the capability or `undefined`; `instanceof` checks a concrete
entity or capability class.

```typescript
import {
    has,
    Ipv4,
    Mobile,
    SimMobile,
    type InterfaceEntity,
    type With,
} from "@rci-tools/interfaces";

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

Use `instanceof` with an entity class when behavior depends on its concrete type,
for example `entity instanceof VlanEntity`.

### Field availability on an entity

Fields can declare `requires` conditions through `feature()`, `component()`,
`custom()`, or `unavailable()`. All listed requirements must pass.
`field.isAvailable()` returns the current result. If a field is unavailable,
`writeConfig()` and field helper functions return an empty `RciQuery[]` array.

```typescript
import { StringField, feature } from "@rci-tools/interfaces";

const hostname = new StringField(entity, "hostname", {
    requires: [feature("hostname")],
});
if (hostname.isAvailable()) {
    hostname.writeConfig("router");
}
```

<a name="interface-status"></a>

## Interface status

`entity.getStatus()` returns the interface status as of the moment the
collection was built, an `EntityStatusInfo`:

- `status`: a key from `ENTITY_STATUS` (for example `CONNECTED`, `DISABLED`,
  `FAIL_LINK`, `FAIL_IPV4`, `NO_HANDSHAKE`) or an application status from
  `EntityStatusRegistry`. The package returns keys; the text is up to the
  application.
- `type`: how to show the status: `SUCCESS`, `WARNING`, `INFO` or `SPECIAL`.
- `kind`: the status of the layer that decided the result (`running`,
  `pending`, `disabled`, …).
- `details`, `extraInfo` (optional): the `details` item behind the status and
  extra data such as the interface address.

The status is computed from the `show.interface` reply only: its
`summary.layer` (one status per layer: `conf`, `link`, `ctrl`, `ipv4`,
`ipv6`) and its `details` (the items behind each layer status). Without
[`details: "yes"`](#reading-from-a-device) the status is `UNKNOWN`.

1. If `conf`, `link` and `ctrl` run and IPv4 runs (or the interface has no IP
   layers, like an access point in a bridge), the result is `CONNECTED`. An
   interface connected only over IPv6 is `CONNECTED` when its DS-Lite, MAP-T
   or CLAT child is connected; otherwise it goes on to step 2 and, if nothing
   answers there, stays `CONNECTED_TO_IPV6`.
2. Otherwise the layers are checked in the order `conf`, `link`, `ctrl`,
   `ipv4`, `ipv6`, and running layers are skipped. For a layer that does not
   run, the entity's status processors try to explain it, for example
   `DISABLED` for a disabled `conf` layer or `FAIL_LINK` when the cable is out.
   The first answer is the result.
3. If no processor answers, the result is `UNKNOWN` and the model logger gets
   a warning.

`getStatus()` takes one boolean argument, `inheritUnderlyingFailures`, `false`
by default. With `true`, if the status of the interface the entity describes
has a `pending` block, the method returns the result of processing that block.
The `pending` block names the interface whose current state blocks the
interface whose status is being determined. Example: a port with no link
blocks an IPoE connection through that port.

## Reading additional data

The library also provides primitives for additional data related to network
interfaces: reads (`InterfaceRead`). Their results are kept separate
from the collection. Each read is an object with the `kind`, `query(target)`,
and `parse(reply, target)` properties. `kind` is `measurement` for changing data
and `static` for values that change only when hardware is replaced.

| Read                               | Kind        | Target            |
| ---------------------------------- | ----------- | ----------------- |
| `interfaceStat`                    | measurement | `InterfaceTarget` |
| `interfaceRrd(attribute, detail?)` | measurement | `InterfaceTarget` |
| `portPhy`                          | static      | `PortEntity`      |

`InterfaceTarget` accepts an entity or a name-only object, for example
`{name: 'GigabitEthernet0/3'}`. `portPhy` accepts only `PortEntity`. Parsers
accept `unknown` replies and do not throw on a malformed structure.
`interfaceStat` accepts a flat reply, a `{stat: ...}` wrapper, or a reply keyed
by interface name. Counters are numbers or `null` when a value is missing
or cannot be parsed; if there are no counter fields, the result is `null` too.
`rxSpeed` and `txSpeed` are the current speeds in bits per second.
`interfaceRrd(attribute, detail)` queries `show.interface.rrd` and returns
the raw record for the application's RRD parser. `portPhy` queries
`show.interface.ethernet.capabilities` and returns the largest positive
`mdi.phy[].speed` value in Mbit/s, or `null` if no speed is usable. The package
does not parse RRD ticks.

`readBatch` builds one query per target name and parses the replies into a `Map`
keyed by interface name. Duplicate names use the first target; missing
and unusable replies stay visible as `problem` values. `no-reply` means
the reply array is shorter than the query list, `device-error` means a top-level
status reports an error, and `unrecognized` means the parser could not use
the reply. On failure the raw reply is kept; a parsed value takes precedence.

```typescript
import { firstValueFrom } from "rxjs";
import { interfaceStat, readBatch } from "@rci-tools/interfaces";

const batch = readBatch(interfaceStat, collection.deviceEntities);
const replies = await firstValueFrom(rci.queue(batch.queries));
const stats = batch.parse(replies);

for (const entity of collection.deviceEntities) {
    const counters = stats.get(entity.name)?.value ?? null;
}
```

## Extending entities

The initialization rules in this section apply to application subclasses too.
The package uses `useDefineForClassFields: true`; for application classes
the application's TypeScript configuration sets this value.

- Do not use parameter properties in entity constructors. Declare class fields
  and initialize them there.
- `InterfaceEntity` sets its own state in its constructor. Set subclass state
  in field initializers; use subclass constructors to register status processors.
- If a subclass needs a constructor, accept
  `collection: InterfaceCollection | null` and pass all three arguments
  to `super(dto, ctx, collection)`. Classes for entities configured through
  interlayers read collection data while initializing fields.
- Field initializers run in declaration order. They can read base class fields
  and earlier initialized fields of the same class.
- A capability or field constructor must not implicitly read other entity fields.
  Pass dependencies as arguments after they are initialized; for example, create
  `Isp` with `{ip: this.ip}`.

Use `KeyMismatches` and `AssertNever` to check that every capability
of an entity is stored under its declared key. Also register replacement
subclasses in `EntityRegistry`; otherwise the key check and lookup result types
will not see their application-specific properties.

```typescript
import { VlanEntity } from "@rci-tools/interfaces";
import type {
    AssertNever,
    InterfaceEntityType,
    KeyMismatches,
} from "@rci-tools/interfaces";

class AppVlanEntity extends VlanEntity {
    public readonly appVlan = true;
}

declare module "@rci-tools/interfaces" {
    interface EntityRegistry {
        AppVlanEntity: AppVlanEntity;
    }
}

export type AppEntityKeysCheck = AssertNever<
    KeyMismatches<InterfaceEntityType>
>;
```

The check reports a type error if a capability is stored under a different
property name. The registry entry also lets the `'appVlan' in entity` check
narrow the result of `get()` to `AppVlanEntity`.

Status processors:

- Implement `LayerProcessor` (`tag`, `layer`, `processedDetails`,
  `processLayer`) and register the processor in the subclass constructor with
  `this.plugProcessor()`. A processor whose `tag` is already registered for the
  same layer is not added: the first one stays (the base class and a subclass
  can register the same processor).
- Processors are called only in step 2 of
  [Interface status](#interface-status).
- A processor runs only when one of its `processedDetails` has the same status
  as the layer. This requires [`details: "yes"`](#reading-from-a-device).
- The first non-null result wins; return `null` to pass. The built-in `conf`
  processor maps a disabled `conf` layer to `DISABLED`. Since `conf` comes
  before `link`, that result stops the search before an app `link` processor
  runs.
- Register application statuses in `EntityStatusRegistry`. For example, the
  extension example's
  [`mws.processor.ts`](https://github.com/Eralde/rci-tools/blob/master/packages/interfaces/examples/extension/mws.processor.ts)
  returns `MWS_NO_LINK` when the link layer is pending and has a pending
  Ethernet detail.

<a name="plugins"></a>

## Plugins and extending `EntityModel`

`createEntityModel({plugins})` accepts `ModelPlugin` objects. A plugin's
`entities` field is an array of resolvers (`EntityResolver`): rules the model
uses to choose the entity class for an interface from a device reply. A resolver
has a `match(dto)` function that decides whether it fits the interface,
and a `ctor` class the model creates in that case. This lets an application
create its own entity classes, for example `MwsMobileEntity` for interfaces
of type `MwsMobile`. A plugin resolver's `id` must not match the ID
of a built-in resolver.

Plugin resolver priorities are 1 to 99; they are checked in descending order.
Current built-in types use priority 100 and above, and the `CommonEntity`
fallback uses 0. Types added later to the package use a priority between 0 and
1, so a plugin resolver wins over those; for current types use
`replaceEntityClass()`. If two plugins give resolvers the same `id`, the later
plugin's resolver replaces the earlier one.

An application class that takes over an unmodelled type from `CommonEntity`
should keep `isp` when the device reports the `Ip` trait.

Use `replaceEntityClass(Base, Sub)` in `ModelPlugin.replace` to make the model
create `Sub` wherever it would create exactly `Base`. `Sub` must extend `Base`;
this is checked when `replaceEntityClass()` is called, not by the compiler. DSL
has several built-in resolution paths, and each creates `DslEntity`, so one
replacement is enough:

```typescript
import {
    createEntityModel,
    DslEntity,
    replaceEntityClass,
} from "@rci-tools/interfaces";
import type { ModelPlugin, DeviceProfile } from "@rci-tools/interfaces";

class AppDslEntity extends DslEntity {
    public readonly appDsl = true;
}

const appPlugin: ModelPlugin = {
    name: "app",
    replace: [replaceEntityClass(DslEntity, AppDslEntity)],
};

declare const runtime: DeviceProfile;

export const model = createEntityModel({
    runtime: () => runtime,
    plugins: [appPlugin],
});
```

`createEntityModel()` throws if two plugins replace the same class, one plugin
lists it twice, or no resolver and no other replacement creates that base class.

A replacement applies only to resolvers whose constructor matches `Base`;
it does not change other classes. For example, a VLAN that a built-in resolver
recognized as an IPoE connection stays `IpoeEntity` after `VlanEntity` is replaced.
If both classes need the same field behavior, create one capability and attach
it with `use()` in both subclasses.

The model applies replacements to drafts too: `collection.create(VlanEntity)`
creates the replacement class. The result type stays `VlanEntity`; call
`collection.create(AppVlanEntity)` if you intend to use the properties
of `AppVlanEntity` specifically.

An application can add entities, interface types, and statuses through
declaration merging. Put one such block in the plugin file. If an entity
declares `roles`, give it the `Roles` type; otherwise TypeScript can report
a circular type inference error. The
[extension example](https://github.com/Eralde/rci-tools/tree/master/packages/interfaces/examples/extension)
contains `MwsMobileEntity`, `AppVlanEntity` with its own field, the `Mws`
capability, and the `MWS_NO_LINK` status; its tests use sample replies. The
status processor is in `mws.processor.ts`.

```typescript
import { replaceEntityClass, VlanEntity } from "@rci-tools/interfaces";
import type {
    EntityResolver,
    EntityStatus,
    ModelPlugin,
} from "@rci-tools/interfaces";
import { AppVlanEntity } from "./app-vlan.entity";
import { MwsMobileEntity } from "./mws-mobile.entity";

declare module "@rci-tools/interfaces" {
    interface EntityRegistry {
        MwsMobileEntity: MwsMobileEntity;
        AppVlanEntity: AppVlanEntity;
    }

    interface InterfaceTypeRegistry {
        MwsMobile: true;
    }

    interface EntityStatusRegistry {
        MWS_NO_LINK: true;
    }
}

export const mwsMobileResolver: EntityResolver = {
    id: "app:mws-mobile",
    priority: 50,
    match: (dto) => dto.show["type"] === "MwsMobile",
    ctor: MwsMobileEntity,
};

export const appPlugin: ModelPlugin = {
    name: "app",
    entities: [mwsMobileResolver],
    replace: [replaceEntityClass(VlanEntity, AppVlanEntity)],
};

export const appStatus: EntityStatus = "MWS_NO_LINK";
```

Add every application entity and every replacement subclass to `EntityRegistry`.
Without that entry the key check does not check the replacement subclass,
and `get()` does not narrow the type to it; the compiler cannot require the entry.
A missing entry does not always cause a type error in `ctor`: the registry
is checked structurally, and a class with the shape of `CommonEntity` can fit
without registration. Register it anyway, then add a resolver or a replacement
so that the model creates the class. Declaration merging changes types
at compile time, but it does not install a resolver or a status handler at run time.

The registries extend types for the whole TypeScript program, not for a single
model. If a program both imports the package and loads it with `require`,
it sees separate registries for ESM and CommonJS. A status added
by the application also needs text or another fallback wherever the application
shows statuses.

<a name="interface-type"></a>

## Interface type

`entity.type` is the interface type from the device reply (`show.type`),
for example `'GigabitEthernet'`, `'Vlan'`, or `'PPPoE'`. The values known
to the package are listed by the `DeviceInterfaceType` type; an application can
add its own through `InterfaceTypeRegistry` (see
[Plugins and extending `EntityModel`](#plugins)). The device can return a type the package
does not know, so `entity.type` is declared as `DeviceInterfaceType | string`.

One connection that the user sees as a single whole often consists of several
interfaces running on top of each other on the device. For example, an internet
connection over PPPoE is a `PPPoE` tunnel on top of a port with IP configured
on it (the IPoE interlayer). If MAP-T, DS-Lite, or CLAT runs on top
of the connection, one more level is added. `entity.type` describes only one level,
so it does not tell how the whole connection is built.

`getTypeInfo()` returns the chain of levels in the `parts` array: the parts go
from the lowest level to the highest.

| Connection                           | `parts`             |
| ------------------------------------ | ------------------- |
| IP directly on a port or VLAN (IPoE) | `['ipoe']`          |
| PPPoE over a port                    | `['ipoe', 'PPPoE']` |
| MAP-T over IPoE                      | `['ipoe', 'MapT']`  |
| IPVC on a DSL line                   | `['ipvc']`          |

The parts are returned as separate strings rather than a ready label so
that the application decides how to show them: translate each part with its own
dictionary, join them into a label such as "IPoE / PPPoE", or show only the top
level.

Lower levels are added to `parts` only for an internet connection. A tunnel
without that role, for example a VPN client, returns only its own type:
the interface below it is just transport. Switch ports and VLANs return `ipoe`,
not `GigabitEthernet` or `Vlan`: for a connection, what matters is that IP
is configured directly on Ethernet, not which port it is.

Besides `DeviceInterfaceType` values, `parts` can contain interlayer names
from `INTERLAYER_NAME` (`ipoe`, `ipvc`) and special types
from `CUSTOM_INTERFACE_TYPE` for built-in modems. What different entities return:

| Entity                                                        | `parts`                                                |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| switch port, VLAN, IPoE                                       | `['ipoe']`                                             |
| IPVC; DSL or a bridge whose IPVC is connected to the internet | `['ipvc']`                                             |
| tunnel with the internet connection role                      | parts of the interface it runs over, then its own type |
| built-in modem                                                | `['INTERNAL_QMI_MODEM']` or `['INTERNAL_LTE_MODEM']`   |
| others                                                        | `[entity.type]`                                        |

A string unknown to the package can appear at any position in `parts`. So check
the key before looking up a label in a complete `Record<EntityTypePart, string>`:

```typescript
import type {
    EntityTypePart,
    InterfaceEntityType,
} from "@rci-tools/interfaces";

declare const labels: Record<EntityTypePart, string>;

const getPartLabel = (part: string): string => {
    return part in labels ? labels[part as EntityTypePart] : part;
};

export const getTypeLabel = (entity: InterfaceEntityType): string => {
    return entity.getTypeInfo().parts.map(getPartLabel).join(" / ");
};
```

## Tests

Run `node_modules/.bin/vitest run` from `packages/interfaces`. Tests use short
replies inline in tests or the typed loader from `src/__fixtures__/loader.ts`;
`src/__fixtures__/README.md` describes the shared fixtures.
