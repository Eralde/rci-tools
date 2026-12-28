<a name="0.3.0"></a>
# 0.3.0 (2026-12-28)

### Breaking Changes

The names follow one rule: a member's name tells whether it returns a saved setting, what the device reports in the
live reply, an answer worked out from settings, or other interfaces. The table lists every changed name. Missing live
state is `null`, not `''`, `0`, `-1` or `'undefined'`; a missing list is `[]`.

The package builds queries and never sends them. A method that refuses its input returns `[]` and logs a warning.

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

### Features

- A setting made of several members has `patchConfig()`: it changes the members you give and keeps the saved ones.
  Writing only a password no longer deletes the whole login. `writeConfig()` takes every member.
- `wifi.encryption` changes single flags; `makeEncryptionModeQueries()` changes the mode in one query and keeps the
  saved key. `writeConfig()` replaces the whole setting and needs `enable`; without it, it returns no queries and logs a
  warning. With `enable: true` and no encryption method, `writeConfig()` and a `patchConfig()` whose merged value has
  that state also return no queries and log a warning unless equal to the saved value.
- `roles.own` lists the roles saved on the interface itself and changes them. A port, DSL and IPVC keep it read only.
- `mac.address` reads and writes the saved address as a whole: a fixed address, a factory address or nothing. Cloning
  is an action of its own, `mac.makeCloneQueries()`.
- `addOne()` is on every list field. `include` and `roles.own` change one member at a time, and their `setAll()` returns
  queries only for the differences; other list fields replace the whole list.
- `iseg.getBoundVlanId()` returns the VLAN number, `0` for `Vlan0`.
- Every interface has `securityLevel`: it reads the saved level and sets `private`, `protected` or `public`.
- WireGuard interfaces have their own class, `WireguardEntity`. It reads and writes the listen port and the peers:
  description, endpoint, keepalive, allowed addresses and shared key. It can also set the private key. The package
  never returns secret keys.
- `peer.makeChangeQueries()` changes several settings of a peer at once and keeps its description, which the device
  would otherwise clear. For a wrong endpoint, address or key it returns no queries and logs a warning without the key.
- `collection.create(WireguardEntity)` creates a WireGuard interface, and `CreatableEntityType` includes `WireguardEntity`.
- An interface that waits because no peer is online has the status `NO_HANDSHAKE` instead of `UNKNOWN`.
- A plugin can add a class for an interface type the package does not know, and the class stays in use when the
  package learns the type later.
- New traits: `MwsMobile`, `XGigabitEthernet` and `XGigabitEthernetPort`.
- New exports: `CompositeField`, `ListenPortField`, `Mac`, `MacAddress`, `NumberField`, `RegisteredCreatableEntityType`,
  `RoleItem`, `RoleListField`, `SECURITY_LEVEL`, `SecurityLevel`, `SecurityLevelField`, `WifiEncryptionConfiguration`,
  `WifiEncryptionField`, `Wireguard`, `WireguardAllowedAddress`, `WireguardEntity`, `WireguardNewPeer`,
  `WireguardPeer` and `WireguardPeerChanges`.

### Bug Fixes

- A malformed number is `null`: `'1 000'` is no longer `1`. The current subnet no longer mixes in saved settings. The
  PIN code and USB power cycle actions return no queries when their input is not valid.
- A role list with commas is split, and `getRoleOwner()` finds an owner that is not the first entry.
- Removing a plain role that another interface has also assigned returns no queries and logs a warning: the device would
  remove both entries.
- Saved WEP keys are removed one by one by `id`, because the device refuses `key: {no: true}`.
- A write of the wrong shape returns no queries and logs a warning: a MAC address of the wrong shape (an old call could
  clear the saved address) and a `via` value that is not text.
- Lookups of a DSL parent, of the DSL connection for internet and of a VLAN id return `null` when there is none, and no
  IPVC query is returned without a DSL parent.
- `connect.readConfig()` of a USB modem reads the saved setting; it was always `true`.
- `ipoe` returns no queries when a VLAN range cannot be written.
- `ip.address` with `dhcp: true` on an interface without the `EthernetIp` trait (a tunnel) returns no queries and logs a
  warning. In 0.2.x it did not turn DHCP on and, without an address, cleared the saved one.
- Changing the options of a field no longer unlocks a write that its requirements forbid.
- `getTypeInfo()` stops at a loop of tunnels instead of failing with "Maximum call stack size exceeded".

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
