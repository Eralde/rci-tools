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
): Promise<string | null | undefined> => {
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
Properties common to all interfaces, such as `name`, `description`, and
`collection`, live in `InterfaceEntity` and its subclasses. Read live state
with methods such as `getCurrentMac()` and `getStatus()`. Entity settings stay
on the entity, for example `ap.hideSsid`.

Every interface has the settings `up` and `securityLevel`.
`securityLevel.readConfig()` returns `'private'`, `'protected'`, `'public'`, or
`null` when no level is saved. A level can be replaced but not cleared.
`isPublic()` tells whether the present level is `public`. Take care: `public` on
the home network can lock you out of the device, and `private` on an internet
connection can open the device to the internet.

Resolver priority decides which class is built. Current built-in types have
priority 100 or higher, so use `replaceEntityClass()` to customize them. Built-in
types added later use a priority between 0 and 1. A matching plugin class wins
over a later built-in class; without a matching plugin rule, the package class
is used.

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

| Capability                | Entity property | Examples                                                          |
| ------------------------- | --------------- | ----------------------------------------------------------------- |
| `Ipv4`                    | `ip`            | `address`, `mtu`, `dns`, `gateway`                                |
| `Isp`                     | `isp`           | `global`, `standby`, `getCurrentPriority()`, `isDefaultGateway()` |
| `Igmp`                    | `igmp`          | `upstream`, `downstream`                                          |
| `Ipv6`                    | `ipv6`          | `address`, `prefix`, `dns`                                        |
| `Roles`                   | `roles`         | `own`, `getRoles()`, `getRoleOwner()`, `hasRole()`                |
| `Wifi`                    | `wifi`          | `band`, `ssid`, `encryption`, `psk`, `getEncryptionMode()`        |
| `Mobile`                  | `mobile`        | `apn`, `cellularMode`, live modem and SIM state                   |
| `DslLink`                 | `dsl`           | related DSL / IPVC operations                                     |
| `Include`                 | `include`       | list fields and `getIncludedEntities()`                           |
| `Mac`                     | `mac`           | saved `address`, `makeCloneQueries()`                             |
| `Deletable` / `Creatable` | `lifecycle`     | creation and deletion queries                                     |
| `Wireguard`               | `wireguard`     | `getCurrentPublicKey()`, `listenPort`, `peers`                    |

The saved roaming flag is the entity's `roaming` field.

`roles.own` is the saved list of `{role, ifor?}` entries. `getRoles()`,
`hasRole()`, `hasAnyRole()`, `getRoleOwner()` and `hasRoleOwner()` describe the
roles an interface serves. A port can read roles from its `ipoe` and `ipvc`
settings; DSL and IPVC read their own saved `ipvc.role`. `getRoleOwner()` uses
the first entry with `ifor`.

Not every entity has every capability. Use `has()` before accessing an optional
capability.

`Isp` requires `Ipv4`. On `CommonEntity` (unmodelled types such as `MwsMobile`),
`isp` exists only when the device reports the `Ip` trait; check it with `has()`.
`isp` alone does not mean that an interface is an internet connection. Read the
saved setting with `isp.global.readConfig().isEnabled`.

For `type: 'Wireguard'`, the model builds `WireguardEntity`. It keeps `roles`,
`ip`, `isp`, `igmp` and `lifecycle` from `CommonEntity` and adds `ipv6`, a
writable `ip.mtu` and the `wireguard` capability. `getCurrentPublicKey()` and
`getCurrentListenPort()` read live state; `listenPort` is the saved port.
`wireguard.peers` joins live peers with saved settings by public key. Peer
settings are fields: `description`, `endpoint`, `keepalive` and
`allowedAddresses`. They and `listenPort` have `writeConfig()`; `''` in
`description` or `endpoint` and `0` in `keepalive` clear the setting, and
`listenPort` takes a number from 1 to 65535. Peer state uses `isOnline()`, `isEnabled()`,
`getCurrentDescription()`, `getCurrentRxBytes()`, `getCurrentTxBytes()` and
`getCurrentVia()`. Missing text or numbers are `null`; missing yes/no state is
`false`. `hasSavedSettings()` and `hasLiveState()` show which reply contains a
peer. `hasSharedKey()` returns only a boolean; never log a whole peer or entity.

```typescript
import { WireguardEntity } from "@rci-tools/interfaces";

const vpn = collection.get("Wireguard0");

if (vpn instanceof WireguardEntity) {
    for (const peer of vpn.wireguard.peers) {
        console.log(
            peer.getCurrentDescription() ?? peer.description.readConfig(),
            peer.isOnline(),
            peer.getCurrentRxBytes(),
            peer.getCurrentTxBytes(),
        );
    }
}
```

Change several settings of a peer with one call:

```typescript
peer.makeChangeQueries({ description: "Laptop", endpoint: "vpn.example.net:51820", keepalive: 25 });
peer.allowedAddresses.addOne({ address: "10.0.0.3", mask: "32" });
peer.makeDeletionQueries();
```

- The device clears a peer's description when a change leaves it out, so every
  query for a change also contains the present one. If you put separate field
  changes into one request, put `description.writeConfig()` last.
- `allowedAddresses.setAll()` and `allowedAddresses` in `makeChangeQueries()`
  replace the whole list. A mask is `255.255.255.0` or `24` for IPv4 and a prefix
  length for IPv6.
- `sharedKey` in `makeChangeQueries()` sets the shared key, `null` removes it,
  and `''` is refused.
- `wireguard.makePrivateKeyQueries({ privateKey })` sets the private key; without
  arguments the device generates one. The old key cannot be read back, and the
  other ends of the tunnel need the new public key.
- If any value is wrong, the method returns no queries and logs a warning.
- Read the settings again before a change. A change of a peer that was deleted
  meanwhile creates it again, with only the changed settings.
- Never log these queries: they can contain keys.

To create an interface, send these queries in one request:

```typescript
import { WireguardEntity } from "@rci-tools/interfaces";

const vpn = collection.create(WireguardEntity);
const queries = [
    ...vpn.lifecycle.makeCreationQueries(),
    ...vpn.wireguard.listenPort.writeConfig(51820),
    ...vpn.securityLevel.writeConfig("private"),
    ...vpn.ip.address.writeConfig({ address: "10.0.0.1", mask: "255.255.255.0", dhcp: false }),
    ...vpn.wireguard.makeAddPeerQueries({ publicKey, allowedAddresses: [{ address: "10.0.0.2", mask: "32" }] }),
    ...vpn.up.writeConfig(true),
];
```

A new interface is off and has the level `public`, its own private key and a
random port. Write `up` last, so that it starts with all its settings. A draft
has no `isp`: to use the VPN as an internet connection, save the configuration,
read the data again and set `isp.global`.

Not tried on a device yet: changes of a peer that is connected.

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
    hostname.writeConfig("device");
}
```

## Writing settings

The package builds queries and never sends them: every method that changes a
setting returns `RciQuery[]`, and you send the queries with your own client. A
method that refuses its input returns `[]` and logs a warning.

**Warning:** `wifi.encryption.writeConfig()` replaces the whole setting. It needs
`enable`: a call without it returns `[]` and logs a warning, and TypeScript
rejects it. Every other member you leave out is turned off, and every saved WEP
key you leave out is deleted. So `{enable: true, wpa3: true}` over WPA2 leaves
only WPA3. With `enable: true` and none of `wpa`, `wpa2`, `wpa3`, `owe` or a real
`key`, `writeConfig()` returns `[]` and logs a warning unless that exact object
is what is saved; `patchConfig()` returns `[]` and logs the same warning when its
merged value has this state and differs from the saved value. Only
`enable: false` opens the network. `readConfig()` may have no `enable`, which
means off; to write back what you read, pass
`{...saved, enable: saved.enable === true}`. Change single members with
`wifi.encryption.patchConfig()`, or the mode with `makeEncryptionModeQueries()`.

```typescript
import type { GigabitEthernetEntity } from "@rci-tools/interfaces";

declare const entity: GigabitEthernetEntity;

const savedAddress = entity.ip.address.readConfig();
const partialQueries = entity.ip.address.patchConfig({dhcp: true});
const completeQueries = entity.ip.address.writeConfig({
    address: '192.0.2.10',
    mask: '255.255.255.0',
    dhcp: true,
});
```

`writeConfig()` replaces the whole setting. Composite writes need every required
member, including `dhcp` for an IP address, `comment` for an APN, and `profile`
for a DSL ISP profile. A missing required member returns `[]` and logs a
warning. `patchConfig()` is available on composite fields and keeps omitted
members; `undefined` and `null` count as omitted. Give all changes of one
setting to one `patchConfig()` call. A second call starts again from the saved
value and returns it again, so in one request the later call wins. Only
`wifi.encryption` returns each changed member as its own query. Unknown keys are ignored with
a warning. `AuthModel.types` contains saved authentication types; an empty list
means automatic authentication.

`ip.address` turns DHCP on only on an interface with the `EthernetIp` trait. On
others (tunnels), `dhcp: true` in `patchConfig()` or `writeConfig()` returns `[]`
and logs a warning, with or without an address; `dhcp: false` and changes
without `dhcp` give queries as before. Traits come from `show interface`, so an
interface made with `collection.create()` has none until the device reply is read
again, and its `dhcp: true` is refused too.

List fields expose `readConfig()`, `getAll()`, `setAll()`, `addOne()` and
`deleteOne()`. `include` has no `deleteAll()`; `setAll([])` removes its members
one at a time. `getAll()` returns the values as texts (for `include` the
interface names, for `roles.own` the roles without `ifor`). For `include` and
`roles.own`, `setAll(texts)` returns queries only for what comes and goes; the
other list fields replace the whole list.

```typescript
import {AccessPointEntity, WIFI_ENCRYPTION} from '@rci-tools/interfaces';

declare const ap: AccessPointEntity;

const mode = ap.wifi.getEncryptionMode();
const queries = ap.wifi.makeEncryptionModeQueries({mode: WIFI_ENCRYPTION.WPA2});
```

`getEncryptionMode()` returns `none` when encryption is off and `null` when it
is on without a known mode or key. `makeEncryptionModeQueries()` keeps the saved
key when you give none. It returns `[]` and logs a warning when the mode needs a
key, a feature or a component that is missing, or when you pass a key that the
mode does not use. Moving to `none`, `owe`, `wep` or an EAP mode clears the saved
key. Send all the queries it returns in one request.

`wifi.encryption.writeConfig()` and `patchConfig()` do not check the `wpa3`
feature: `{enable: true, wpa3: true}` on a device without WPA3 gives queries that
turn WPA2 off and WPA3 on; `makeEncryptionModeQueries()` refuses a WPA3 mode
without the feature.

`via.writeConfig(name)` accepts a string target; `''` clears it. Other values
return `[]` with a warning.

## Device limits

| Setting | Limit |
| --- | --- |
| `roles.own` | Holds `{role, ifor?}` objects. On ports, DSL and IPVC the package keeps it read only: on a port it was not checked, and DSL and IPVC take their role from `ipvc`. Writing was checked on one device (firmware 6.00), on PPTP only. |
| A role also assigned by another interface | A plain removal would delete both entries, so the package returns no queries and logs a warning. |
| WEP keys | The package removes them one at a time, by `id`. The device refuses `key: {no: true}`. |
| `mac.address` | A saved factory address cannot be removed. While both a fixed `mac` and a factory address are saved, the fixed `mac` wins. |

`mac.address` takes the whole saved form: `{mac}`, `{factory}` or `{}`. Writing
`{}` removes a saved fixed address; a saved factory address stays saved.
Clearing a factory address alone returns no queries and logs a warning.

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

### Naming rules

A member's name tells what it returns. Follow the same names in your own
classes and capabilities.

- **Identifier:** a readonly property that never changes: `entity.name`,
  `port.label`, `peer.publicKey`.
- **Setting:** a field. `readConfig()` returns the saved value. `writeConfig(value)`
  writes all of it and returns `[]` when it is already saved.
- **Part of a setting:** a field with several members also has
  `patchConfig(changes)`. A member that is left out, `undefined` or `null` keeps
  its saved value. Give all changes of one setting to one call.
- **List setting:** `readConfig()`, `getAll()`, `setAll()`, `addOne()` and
  `deleteOne()`.
- **Derived value:** an answer worked out from settings that cannot be turned
  back into them: `get<What>()`, without `Current`. It is `null` when the package
  cannot tell. If it can be written, the builder is `make<What>Queries()`.
- **State:** what the device said in the live reply: `getCurrent<What>()`. Values that belong
  together come back as one plain object from one method.
- **Yes/no:** `is…()` for state and for answers about settings; `has…()` asks
  whether something is there.
- **Child objects:** a readonly property built once, such as `wireguard.peers`.
- **Other interfaces:** name the method after what it returns, such as
  `getViaEntity()` or `getRoleOwner()`. It returns one interface or `null`; a
  plural name such as `getIncludedEntities()` returns a list or `[]`.
- **Actions and builders:** `make<What>Queries()`. An action has no saved value
  to read back, for example `mac.makeCloneQueries()`.
- **A missing value:** state is `null` and a list is `[]`; a number must parse in
  full, so `'1 000'` is `null` (port speed, last change and DDMI keep their
  `parseFloat` reading). A setting returns its field default. A real `0` or
  `false` stays as it is.
- **Exceptions:** `getStatus()` and `getTypeInfo()` combine settings and state.
  `mobile.isPlugged()` is `true` when the reply has no `plugged`, because the
  device treats only `plugged: no` as unplugged. `peer.hasSharedKey()` stands in
  for the secret key, which the package never returns.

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

## Upgrading from 0.2.x to 0.3.0

The rows come from comparing the exported names and the public members of the
built 0.2.4 and 0.3.0 declarations.

Three changes touch most code:

- Missing live state is `null`, not `''`, `0`, `-1` or `'undefined'`; a missing
  list is `[]`.
- `writeConfig()` takes every member of a setting. To change one member, call
  `patchConfig()`.
- A plugin class wins over a later built-in class for the same interface type.

| Old name | New name | What changes |
| --- | --- | --- |
| `rename: string` | `rename: StringField` | Read saved text with `readConfig()` and write it with `writeConfig()`. |
| `status.link`, `status.up`, `status.connected` | `isLinkUp()`, `isUp()`, `getStatus()` | Link and up are live booleans. `getStatus()` returns status details; `status.connected` is removed. |
| `getIndex()` | `index` | Readonly number or `null`. |
| `getCurrentMac()`, `getCurrentAddress()`, `getCurrentMask()`, `getCurrentOpmode()`, `getCurrentSource()`, `getCurrentDestination()`, `getCurrentSsid()`, `getCurrentPhone()`, `getCurrentImei()`, `getCurrentModemName()`, `getCurrentStandard()`, `getCurrentApn()`, `getCurrentOperatorName()`, `getCurrentSignalLevel()` | same names | Return `null` instead of `''`, `0` or `-1` when the reply has no value, an empty text or a malformed one. `getCurrentAddresses()` returns `[]`. |
| `getMasterEntity()`, `getParentDslEntity()` | same names | Return `null` when there is no such interface. |
| `getGroup()`, `getUptime()`, `usedby` | `getCurrentGroup()`, `getCurrentUptime()`, `getCurrentUsedBy()` | Missing text and numbers are `null`; used-by is always a string list. |
| Port `link`, `medium`, `sfp` | `getCurrentLink()`, `getCurrentMedium()`, `getCurrentSfp()` | Live data uses method names; a missing SFP module is `null`. |
| Port `getLabel()`, `getSwitchId()`, `isCablePlugged()` | `label`, `switchId`, `isLinkUp()` | Label and switch ID are readonly properties; link state uses `isLinkUp()`. |
| DSL `isCableDown()`, `isCableDiagnosticsAvailable()` | `!isCablePlugged()`; removed | `isCableDown()` was the opposite of `isCablePlugged()`. `isCableDiagnosticsAvailable()` always returned `false`. |
| `IpvcEntity.parentDslId` | `entity.dsl.getParentDslEntity()?.name` | The method returns the parent DSL interface, or `null` when the collection has none. |
| `roles.getChangeRoleQuery(roles)` | `roles.own.setAll(roles)` | Returns queries only for the roles that come or go, not for the whole list. On a port, DSL and IPVC it returns no queries. |
| `getIncludeQueries(id)`, `getExcludeQueries(id)` | `include.addOne()`, `deleteOne()`, `setAll()` | List methods add or remove one member; `setAll()` returns queries only for the differences. |
| `getScalarList()`, `setScalarList()` of list fields | `getAll()`, `setAll()` | Same behavior under shorter names. |
| `getSubnetString()`, `getSubnetSize()` | `getCurrentSubnet()`, `getCurrentPrefixLength()` | Read live state only; missing or invalid values are `null`. |
| `hasConflictWith()` | `getConflictEntity()` | Returns the matching IPv4 entity or `null`. |
| `getPriority()` | `getCurrentPriority()` | Returns `null` for missing or invalid data; numeric zero stays zero. |
| `mobile.getConnectionInfo()`, `MobileConnectionInfo` | `getCurrentModemName()`, `getCurrentImei()`, `getCurrentStandard()`, `getCurrentOperatorName()`, `getCurrentApn()`, `mobile.apn.readConfig().apn`, `entity.auth.readConfig()` | Read each value by its own method. The `Mobile` constructor no longer takes `{auth}`. |
| `getSimState()`, `getPinAttemptsCount()` | `getCurrentSimState()`, `getCurrentPinAttempts()` | Missing values are `null`; `0` attempts stays `0`. |
| `getSetPinCodeQueries()`, `rebootUsbDevice()` | `makeSetPinCodeQueries()`, `makeUsbPowerCycleQueries()` | Action builders reject invalid input and return no queries. |
| `isPlugged()` | same | Only exact `plugged: 'no'` means unplugged; missing or unknown values mean plugged. |
| `getWebAddress()`, entity `isInternalModem()` | `getCurrentWebAddress()`, `mobile.isInternalModem()` | Web address may be `null`; modem answer belongs to `mobile`. |
| `isRoamingEnabled` | `roaming` | Use the saved `BooleanField`. |
| `band()`, `getBand()` | `band` | Wi-Fi band is a property. |
| `encryption()`, `getEncryptionQueries()` | `encryption`, `getEncryptionMode()`, `makeEncryptionModeQueries()` | Saved flags and WEP keys are in a field; mode can be `null` when unknown. EAP modes are known only when `DeviceProfile.components` has `wpa-eap`; the argument is gone. |
| `passkeyToShow()`, `wepKeys()`, `defaultWepKey()`, `WepKey`, `WepKeys` | `psk.readConfig()`, `encryption.readConfig().key` | Use saved fields; the old helper types and methods are removed. |
| `getRemainingDfsCheckDuration()` | `getCurrentRemainingDfsCheckDuration()` | Missing or malformed state is `null`, not `0`. |
| `getCurrentVlanId()` | `getBoundVlanId()` | Returns the VLAN number (`0` for `Vlan0`) or `null` when the name is missing or has no number. 0.2.x returned the text after `Vlan`, `''` when missing. |
| `mac.readConfig()`, `mac.writeConfig({mode, address})` | `mac.address.readConfig()`, `mac.address.writeConfig()` | `entity.mac` is now an object with the field `address`. The saved form is `{mac}`, `{factory}` or `{}` instead of `{mode, address}`: `MANUAL` becomes `{mac: address}`, `DEFAULT` becomes `{}`, `CLONE` becomes `mac.makeCloneQueries()`. `getDefaultValue()` returns `{}`. |
| `mac.getCurrentAddress()`, `mac.getCurrentMac()` | `entity.getCurrentMac()` | The address the interface uses now, from the live reply; `null` when the reply has none. |
| `mac.setAddress(mac)`, `mac.setDefaultAddress()`, `mac.cloneAddress()` | `mac.address.writeConfig({mac})`, `mac.address.writeConfig({})`, `mac.makeCloneQueries()` | Writing the saved value returns no queries. |
| `MAC_ADDRESS_MODE`, `MacAddressConfiguration` | removed; `MacAddress` added | A factory address cannot be removed; a fixed `mac` wins while both are saved. |
| `ViaField.setEntity()` | `via.writeConfig(name)` | Pass the target name or `''`; an unchanged target returns no query. |
| `writeConfig(Partial<T>)` | `writeConfig(T)` and `patchConfig(Partial<T>)` | Whole writes need required members. Patches keep omitted, `undefined` and `null` members. |
| Public `getValueChangingQuery()` | protected `BaseField.getValueChangingQuery()` | Removed from `WritableField`; subclasses can override the protected hook. |
| `AuthModel.type`, `AUTH_TYPE.AUTO` | `AuthModel.types`, `[]` | Store all enabled authentication types; empty list means automatic. |
| Optional IP/APN/DSL profile members | required `dhcp`, `comment`, `profile` | `writeConfig()` needs them. |
| `IpoeField.writeConfig(MinimalIpoeModel)` | `writeConfig(NetworkIpoeModel)` | Supply `inet`, `iptv` and `voip`; creation still accepts `MinimalIpoeModel`. |
| `isp.global.order`, `isp.global.isEnabled` | `isp.global.readConfig()` | Default `isEnabled` is `false` (was `true`). `{isEnabled: true, order: -1}` gives the automatic order. |
| USB modem `connect.readConfig()` | same | Reads the saved setting: `false` when `connect no` is saved. In 0.2.x it read a wrong path and was always `true`. Writing the saved value returns no query; 0.2.x always returned one. |
| `AdjustMssField.getDefaultValue()` | same | Returns `false` (was `true`). `readConfig()` did not change. |
| Public `entity` on setting fields, `IpvcField.ipvcConfiguration` | protected members | Read through each field's public methods. |
| `STANDARD_UNKNOWN`, `SIM_CARD_STATE.UNKNOWN` | removed | Missing state is `null`, not an empty-string enum value. |
| `getInetIpvc(): IpvcEntity \| null` | same name with `IpvcEntity \| DslEntity \| null` | A DSL root can be the saved internet IPVC. |
| `collection.create(Class)` | same | Throws when the class has no static `DEVICE_TYPE` or its `lifecycle` has no `makeCreationQueries()`. It also accepts such classes that a plugin registered. |
| `CommonEntity` for a WireGuard interface | `WireguardEntity` | Code that checks for `CommonEntity` no longer finds WireGuard interfaces. |
| Own member `securityLevel` in a class of your application | rename it | Every interface now has the field `securityLevel`, so such a class no longer compiles. |
| `EntityTypePart`, `EntityStatus` | + `'Wireguard'`, + `'NO_HANDSHAKE'` | A complete `Record<EntityTypePart, string>` or `Record<EntityStatus, string>` needs the two new keys. |
| Port `roles.getRoles()`, `roles.hasRole()`, `getRoleOwner()`, `isWanPort()` | same names | A port in an IPTV or VoIP list answers `iptv` or `voip`, not `inet`, so `isWanPort()` is `false` for it (it was `true`). A port of an IPVC connection with the roles `inet,iptv` is a WAN port. A port in several lists has several roles. `getRoleOwner()` finds the `ipoe` interface for IPTV and VoIP ports; it returned `null`. |

## Tests

Run `node_modules/.bin/vitest run` from `packages/interfaces`. Tests use short
replies inline in tests or the typed loader from `src/__fixtures__/loader.ts`;
`src/__fixtures__/README.md` describes the shared fixtures.
