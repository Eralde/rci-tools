import type {RciQuery} from '@rci-tools/core';

/** An interface entity or a name-only target for a per-interface read. */
export interface InterfaceTarget {
  readonly name: string;
}

/** A pure query and parser for a value read outside the collection snapshot. */
export interface InterfaceRead<Target extends InterfaceTarget, Value, Path extends string = string> {
  /** 'measurement' changes by itself; 'static' stays the same until hardware or saved configuration changes. */
  readonly kind: 'measurement' | 'static';
  /** Builds the same query, with data keys in the same order, for the same target. */
  readonly query: (target: Target) => RciQuery<Path>;
  /** Parses a reply without throwing. `null` means the reply holds nothing usable. */
  readonly parse: (reply: unknown, target: Target) => Value | null;
}
