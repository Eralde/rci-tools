import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {WireguardAllowedAddress, WireguardPeerChanges} from '../../capabilities/wireguard';
import {isWireguardEndpoint, isWireguardKey, normalizeWireguardAddress} from '../../helpers/wireguard.helper';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {type GenericObject, NO_COMMAND} from '../../rci';

export const MAX_KEEPALIVE = 65535;

const ADDRESS_FORMS = 'an allowed address needs an IPv4 or IPv6 address and a mask (255.255.255.0 or 24; for IPv6 a prefix length)';

/** What a peer field needs from its peer. */
export interface PeerWriter {
  change(changes: WireguardPeerChanges): RciQuery[];
  changeAddresses(entries: WireguardAllowedAddress[], extra?: GenericObject): RciQuery[];
}

/** The settings a change is compared with; a new peer has none. */
export interface PeerSettings {
  description: string;
  endpoint: string;
  keepalive: number;
  /** Made by `toEntry()`. */
  allowedAddresses: WireguardAllowedAddress[];
  hasSharedKey: boolean;
  /** A peer that is not there yet: its address list needs no `{no: true}` in front. */
  isNew: boolean;
}

export const NO_SETTINGS: PeerSettings = {
  isNew: true,
  description: '',
  endpoint: '',
  keepalive: 0,
  allowedAddresses: [],
  hasSharedKey: false,
};

/**
 * The device empties the comment of a peer when a change leaves it out, so every entry contains the comment the
 * peer has now, if it has one.
 */
export const makePeerQueries = (
  interfaceName: string,
  key: string,
  comment: string,
  members: GenericObject,
): RciQuery[] => {
  const entry = {key, ...(comment ? {comment} : {}), ...members};

  return makeConfigurationQueries(interfaceName, 'wireguard.peer', [entry]);
};

// One form for comparing and for the queries. A value that is not an address keeps its two members, so that it can be refused.
export const toEntry = (item: unknown): WireguardAllowedAddress => {
  const {address, mask} = (item ?? {}) as WireguardAllowedAddress;

  return normalizeWireguardAddress(address, mask) ?? {address, mask};
};

const isSavedAddress = (item: unknown, saved: PeerSettings): boolean => {
  return saved.allowedAddresses.some((entry) => _.isEqual(entry, toEntry(item)));
};

// The order and duplicates do not matter.
const isSameAddressList = (list: unknown[], saved: PeerSettings): boolean => {
  return _.isEmpty(_.xorWith(list.map(toEntry), saved.allowedAddresses, _.isEqual));
};

const oneOrClear = (value: string | number, name: string): GenericObject => value ? {[name]: value} : {...NO_COMMAND};

const isKeepalive = (value: unknown): boolean => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_KEEPALIVE;
};

export const getKeyProblem = (kind: string, key: unknown): string | null => {
  return isWireguardKey(key) ? null : `the ${kind} is not 32 bytes in base64`;
};

/**
 * An address that is saved already is never refused, in whatever form it is saved: a list that the caller passes back
 * as it was read must not fail. Only the others are checked.
 */
export const getAddressesProblem = (list: unknown, saved: PeerSettings): string | null => {
  const isGood = Array.isArray(list)
    && list.every((item) => {
      const {address, mask} = toEntry(item);

      return isSavedAddress(item, saved) || normalizeWireguardAddress(address, mask) !== null;
    });

  return isGood
    ? null
    : ADDRESS_FORMS;
};

interface MemberRule<Value> {
  isSame(value: Value, saved: PeerSettings): boolean;
  /** The reason a value is refused, or `null`. It never contains a key. */
  getProblem(value: unknown, saved: PeerSettings): string | null;
  make(value: Value, saved: PeerSettings): GenericObject;
}

type RuleValue<Name extends keyof WireguardPeerChanges> =
  | NonNullable<WireguardPeerChanges[Name]>
  | (Name extends 'sharedKey' ? null : never);

const RULES: {[Name in keyof WireguardPeerChanges]-?: MemberRule<RuleValue<Name>>} = {
  description: {
    isSame: (value, saved) => value === saved.description,
    getProblem: (value) => typeof value === 'string' ? null : 'the description is not a text',
    make: (value) => ({comment: value}),
  },
  endpoint: {
    isSame: (value, saved) => value === saved.endpoint,
    getProblem: (value) => value === '' || isWireguardEndpoint(value) ? null : 'the endpoint is not host:port',
    make: (value) => ({endpoint: oneOrClear(value, 'address')}),
  },
  keepalive: {
    isSame: (value, saved) => value === saved.keepalive,
    getProblem: (value) => isKeepalive(value) ? null : `the keepalive is not an integer from 0 to ${MAX_KEEPALIVE}`,
    make: (value) => ({'keepalive-interval': oneOrClear(value, 'interval')}),
  },
  allowedAddresses: {
    isSame: (value, saved) => Array.isArray(value) && isSameAddressList(value, saved),
    getProblem: getAddressesProblem,
    make: (value, saved) => {
      const entries: GenericObject[] = _.uniqWith(value.map(toEntry), _.isEqual);

      return {'allow-ips': saved.isNew ? entries : [{...NO_COMMAND}, ...entries]};
    },
  },
  sharedKey: {
    isSame: (value, saved) => value === null && !saved.hasSharedKey,
    getProblem: (value) => value === null ? null : getKeyProblem('shared key', value),
    make: (value) => ({'preshared-key': value ?? {...NO_COMMAND}}),
  },
};

/** Members that change, as the device takes them, and the reasons to return no queries. */
export const collectMembers = (
  changes: WireguardPeerChanges,
  saved: PeerSettings,
): {members: GenericObject; problems: string[]} => {
  const members: GenericObject = {};
  const problems: string[] = [];

  Object.entries(changes).forEach(([name, value]) => {
    const rule = _.has(RULES, name) ? RULES[name as keyof WireguardPeerChanges] as MemberRule<unknown> : null;

    if (!rule) {
      problems.push(`unknown member ${name}`);
    } else if (value === undefined || (value === null && name !== 'sharedKey') || rule.isSame(value, saved)) {
      return;
    } else {
      const problem = rule.getProblem(value, saved);

      if (problem) {
        problems.push(problem);
      } else {
        Object.assign(members, rule.make(value, saved));
      }
    }
  });

  return {members, problems};
};
