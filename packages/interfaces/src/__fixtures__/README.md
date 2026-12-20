# Test fixtures

- `wireless/`: segment and Wi-Fi entities for requirements, status, and default-band tests.
- `ethernet/`: VLAN, IPoE, and IP46 entities for collection and field tests.
- `all-types/`: one entity for each concrete class, DSL replies, and full-collection loops.
- `status-details/`: device-captured `show.interface` status details for connected, link-down, disabled, and mobile entities, and `ip.global` from `show.sc.interface`.
- `ports/show-interface-combo-sfp-active.json`: maps an active SFP module and DDMI values.
- `ports/show-interface-combo-rj45-active.json`: maps the RJ45 side of a combo port.
- `ports/show-interface-separate-sfp-no-module.json`: maps a separate SFP port without a module.
