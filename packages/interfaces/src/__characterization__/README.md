# Entity characterization

This directory records current `@rci-tools/interfaces` behavior against small, sanitized device-response fixtures. A probe is one observable value or method call captured for an entity. Probe IDs name the v4 capability path; probe bodies call the current API until migration changes those bodies.

Each snapshot covers one scenario and concrete entity class. The harness creates a fresh model and collection for every probe, so a probe that mutates a field cannot change another probe's result. Snapshot JSON keys are sorted recursively. Values serialize with visible `undefined`, named entity references, and evaluated localization functions. A throwing probe records `{"$throws":"message"}` and does not stop the rest of the class snapshot.

## Add a scenario

1. Add sanitized `show_interface.json`, `show_sc_interface.json`, optional interlayer response files, and optional `runtime.json` under `fixtures/<scenario>/`.
2. Include the status details needed to reach each processor branch the scenario covers, plus an all-running entity and an unmatched-status entity.
3. Add the scenario name and a probe set to `probes/index.ts`; add class-specific calls in a group probe module when needed.
4. Run `pnpm test -- characterization` from `packages/interfaces`, then inspect every new snapshot and confirm existing snapshots stayed unchanged.

## Snapshot updates

Snapshots are baselines for existing behavior, including odd results and errors. Do not update or remove a snapshot to make a changed result pass. An existing snapshot may change only when a task explicitly authorizes a new baseline and includes review of the behavior change. Inspect each reported change before accepting it; unexpected value changes need investigation.

Compare current snapshots with a Git baseline from `packages/interfaces`:

```bash
pnpm exec tsx scripts/snapshot-diff.ts --base HEAD
pnpm exec tsx scripts/snapshot-diff.ts --base HEAD --expect src/__characterization__/part-2.task-1.expected-changes
```

The first command prints added (`+`), removed (`-`), and changed (`~`) probe values. `--expect` checks that only listed changes occurred and reports unmatched changes or unused expectations. `--base-dir <dir>` compares against a snapshot tree laid out under `__snapshots__/`.

Do not place credentials, PSKs, PINs, WEP keys, private keys, or unredacted device identifiers in fixtures or snapshots.

## Capture fixtures (GET only)

From `packages/interfaces`, run `npx tsx scripts/capture-fixtures.ts <url> <scenario>`. The script sends GET requests to `/rci/show/interface`, `/rci/show/sc/interface`, `/rci/show/sc/interface/ipoe`, `/rci/show/sc/interface/ipvc`, and `/rci/show/version`, then writes sanitized response files and `runtime.json` under `src/__characterization__/fixtures/<scenario>/`. Missing optional `ipoe` or `ipvc` responses (HTTP 404) are skipped with a message; other non-OK responses fail capture. It does not send configuration requests.

Before keeping captured files, inspect each response and runtime file by eye. Confirm no passwords, PSKs, SIM PINs, WEP keys, private keys, personal identifiers, or other sensitive values remain. Keys named `psk`, `password`, `pin`, `secret`, `key`, `passkey`, `puk`, and `passphrase` are replaced recursively with `REDACTED`; review all other values too.

Add the scenario to `SCENARIOS` and register its probes in `probes/index.ts`. Generate its new snapshots with `pnpm test -- characterization` from `packages/interfaces`, then inspect the new snapshot files and run `pnpm exec tsx scripts/snapshot-diff.ts --base HEAD`. Review every change. Existing snapshots remain frozen unless a task explicitly authorizes a new baseline.
