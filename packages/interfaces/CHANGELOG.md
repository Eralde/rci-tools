<a name="0.2.4"></a>
# 0.2.4 (2026-12-26)

### Breaking Changes

- The exported type `RuntimeInput` is renamed `DeviceProfile`; the old name is gone.

### Bug Fixes

- Port role detection handles partial IPoE and IPVC entries and matches comma-separated port labels exactly.

<a name="0.2.3"></a>
# 0.2.3 (2026-12-21)

### Bug Fixes

- Port lists (`stringToPortsArray`, used by the ipoe and iseg fields) and IPVC roles no longer throw
  "split is not a function" after bundling: they no longer use lodash `chain`, whose methods a bundler can drop.

<a name="0.2.2"></a>
# 0.2.2 (2026-12-20)

### Features

- `CommonEntity` has `isp: Isp | undefined` when the device reports the `Ip` trait. Unmodelled IP interfaces such as
  `MwsMobile` and `Wireguard` can read and write `ip.global` and use `getPriority()` / `isDefaultGateway()`; check
  capability presence with `has(entity, Isp)`. `isp.global` also needs the device's `global` key, and both `isp.global`
  and `isp.standby` need router mode.

### Behaviour Changes

- `isp.global` is now unavailable outside router mode on every entity class. Previously, a device reply with `global`
  made it available in any runtime mode.

<a name="0.2.1"></a>
# 0.2.1 (2026-12-20)

### Bug Fixes

- `getStatus()` of an interface connected only over IPv6 is `CONNECTED` when its DS-Lite, MAP-T or CLAT child is
  connected. Before, that rule never ran, and such an interface showed the failure of its IPv4 layer (for example
  `FAIL_IPV4`). Without a connected child, and when no status processor answers, the status is now
  `CONNECTED_TO_IPV6` instead of `UNKNOWN`.

### Features

- `InterfaceStat` has `rxSpeed` and `txSpeed`: the current speeds in bits per second from `show interface stat`, or
  `null`. Both are required members, so code that builds an `InterfaceStat` object itself must add them.

### Documentation

- README: a section on interface status (`getStatus()`: what it returns, which reply data it reads, how it decides),
  a list on status processors, and a link to the extension example (`examples/extension`: a WireGuard entity with a
  capability and a status processor, a replaced VLAN class, tests on real device replies).

<a name="0.2.0"></a>
# 0.2.0 (2026-12-19)

### Breaking Changes

- `entity.type` is now `DeviceInterfaceType | (string & {})`; `getTypeInfo().parts` and `getIp46TypeParts()` hold
  `EntityTypePart | (string & {})`. Devices report unmodeled interface types (for example `Wireguard`), whose entities
  are `CommonEntity`, so these values were never in the old closed union. Code that indexes a
  `Record<DeviceInterfaceType, …>` with `entity.type` or switches over it exhaustively must guard first, for example
  `type in LABELS ? LABELS[type as DeviceInterfaceType] : type`.
- `createEntityModel()` throws for plugin resolver priorities outside 1–99 or not finite, or for a plugin resolver that
  reuses a core resolver id. Use `replaceEntityClass()` to swap a built-in entity class.
- `InterfaceEntityType` and `IndestructibleEntityType` include `FastEthernetEntity`.

### Features

- `replaceEntityClass(Base, Sub)` with `ModelPlugin.replace` builds `Sub` wherever a resolver builds exactly `Base`,
  and when `collection.create(Base)` creates a draft. `replaceEntityClass()` throws if `Sub` does not extend `Base`;
  `createEntityModel()` throws for duplicate replacements or when no resolver or other replacement builds the base.
- `EntityRegistry`, `InterfaceTypeRegistry`, and `EntityStatusRegistry` let an application add entity classes,
  interface types, and statuses with `declare module '@rci-tools/interfaces'`. `InterfaceEntityType`,
  `DeviceInterfaceType`, `EntityTypePart`, and `EntityStatus` include those additions.
- `CoreEntityType`, `CoreInterfaceType`, and `CoreEntityStatus` name the package's own lists.

<a name="0.1.1"></a>
# 0.1.1 (2026-12-19)

### Bug Fixes

- `snapshotQueries()` now sends `show.interface` with `details: "yes"`; hosts that build their own query list must
  add it.
- Recognize both `link down` and `link-down` as IPv4 link failures.
- Map `sim-removed` to `SIM_NOT_INSERTED` for interfaces with the `Mobile` trait.

<a name="0.1.0"></a>
# 0.1.0 (2026-12-18)

First release of `@rci-tools/interfaces`, a TypeScript model for network interfaces on Keenetic and Netcraze devices.

### interface model

Build typed entities and capability-backed fields from interface replies. Collections group a single read's entities,
runtime context, and shared configuration data; entity fields expose status, configuration reads, and write queries.

### snapshot reads

Build device snapshot queries, map keyed replies into model input, and create a fresh collection after each refresh.
Per-interface reads expose counter measurements, raw RRD replies, and Ethernet PHY capability data with aligned batch
parsing.
