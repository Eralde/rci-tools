# Changelog

## Unreleased

### Breaking changes

- Shared interface behavior moved from entity properties and methods onto capabilities, such as `ip`, `isp`, `igmp`,
  `ipv6`, `roles`, `wifi`, `mobile`, `dsl`, `include`, and `lifecycle`.
- IPv4 fields moved to `entity.ip` (`mtu`, `dnsV4` becomes `ip.dns`); IGMP fields moved to `entity.igmp`.
- ISP operations moved to `entity.isp`; global settings are now `entity.isp.global`. Global settings are no longer
  available on common, access-point, or segment entities.
- `isIsp()` and `findIspTunnel()` were removed. Applications can implement their own `isIsp()`; see the README.
- `makeInsertionQueries()` and `makeDeletionQueries()` moved to `entity.lifecycle.makeCreationQueries()` and
  `entity.lifecycle.makeDeletionQueries()`. Non-IPVC DSL entities no longer expose deletion through `lifecycle`.
- Interlayer creation helpers moved to static `creation.makeQueries()` methods on `IpoeEntity`, `IpvcEntity`, and
  `SegmentEntity`.
- `entity.roles` now contains a `Roles` capability instead of an array of `NdmNetworkRole` values.
- `FieldOptions.requiredFeature`, `requiredComponent`, and `customRequirement` were replaced by `FieldOptions.requires`.
- `entity` on `ObjectListField` and `ConnectField` is now `protected`.
- Entity constructors no longer accept `DelayedInitActions`; `onInit()` and `DelayedInitActions` were removed. Consumer
  entity subclasses must follow the initialization rules in the README.
- `getCurrentMac()` moved from the entity to `entity.mac.getCurrentMac()`.
- The ts-mixer-era merged interfaces were removed from 12 entity classes. Each `XEntity` is now a class only; consumers
  importing the entity type by name remain unaffected.

### Changed without a breaking API change

- `statusProcessor` is now a lazy getter.
