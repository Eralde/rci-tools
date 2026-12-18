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
