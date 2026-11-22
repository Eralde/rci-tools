# Variant A prototype: one base class + capability objects

Throwaway prototype for the ts-mixer replacement described in the
[v4 migration map](../../../docs/superpowers/discussions/2026-11-21-interfaces-capabilities-migration-map-v4.md).
Not part of the package: it is outside `src/`, so `typecheck`, `lint`, `test`
and `build` ignore it.

- `src/core.ts`: `InterfaceEntity`, keyed `Capability<K>`, `use()` / `get()` / `has()` / `With<C>`, key checks
- `src/fields.ts`: `BaseField` with a lazy baseline, `StringField`
- `src/capabilities.ts`: `Ipv4`, `Roles`, `PortRoles`, `Deletable`, `Creatable`
- `src/entities.ts`: `VlanEntity`, `PortEntity`, `OtherEntity`, `buildCollection()`
- `src/run.ts`: runtime checks on device data and comparison with the current code
- `src/typecheck.ts`: compile-time expectations (`@ts-expect-error`)
- `checks/`: initialization-order pitfall (TS2729 and its runtime counterpart)

The prototype uses standard class field semantics (`useDefineForClassFields: true`).

## Run

All commands are run from `packages/interfaces`.

```sh
# 1. Build the current implementation; the prototype compares itself with `dist/`
npx tsup

# 2. Compile-time checks (no output, exit code 0 = pass)
npx tsc -p prototype/tsconfig.json --noEmit

# 3. Runtime checks against the saved characterization scenario (no device access)
npx tsx --tsconfig prototype/tsconfig.json prototype/src/run.ts src/__characterization__/fixtures/ethernet

# 4. Initialization-order pitfall
npx tsc -p prototype/checks             # expect exactly one error: TS2729 in bad-init.ts
npx tsx --tsconfig prototype/tsconfig.json prototype/checks/bad-init-runtime.ts   # prints `owner.dto = undefined`

# 5. Optional: look at the emitted declarations
npx tsc -p prototype/tsconfig.json --emitDeclarationOnly && cat prototype/out/entities.d.ts
```

`tsx` is not a declared dependency of `@rci-tools/interfaces`; it is available
through the workspace (`packages/core` depends on it). If `npx tsx` is missing,
use `pnpm dlx tsx@4.23.0` instead.

The runtime checks cover property-key lookup (including a mismatched property
name), subclass lookup, entity field and capability ownership, parity with the
current implementation, and processor registration. Compile-time checks cover
the inaccessible symbol key brand, capability-property key matches, and exported
capability keys used by entities.
