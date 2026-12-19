<a name="0.1.1"></a>
# 0.1.1 (2026-12-19)

### Bug Fixes

- `snapshotQueries()` now sends `show.interface` with `details: "yes"`; hosts that build their own query list must add it.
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
