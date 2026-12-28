import {isRecord} from '../reads/reply.utils';

export type RawWireguardObject = Record<string, unknown>;

export interface IndexedWireguardPeer {
  index: number;
  peer: RawWireguardObject;
}

export const readString = (value: unknown): string | null => {
  return typeof value === 'string' && value.length > 0 ? value : null;
};

export const readNumber = (value: unknown): number | null => {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

export const readWireguard = (reply: unknown): RawWireguardObject | null => {
  if (!isRecord(reply)) {
    return null;
  }

  const wireguard = reply['wireguard'];

  return isRecord(wireguard) ? wireguard : null;
};

export const readIndexedPeers = (reply: unknown): IndexedWireguardPeer[] => {
  const peers = readWireguard(reply)?.['peer'];

  if (!Array.isArray(peers)) {
    return [];
  }

  return peers.flatMap((peer, index) => isRecord(peer) ? [{index, peer}] : []);
};

export const readPeers = (reply: unknown): RawWireguardObject[] => {
  return readIndexedPeers(reply).map(({peer}) => peer);
};

const KEY_PATTERN = /^[A-Za-z0-9+/]{43}=$/;
const LABEL_PATTERN = /^[A-Za-z0-9_]([A-Za-z0-9_-]{0,61}[A-Za-z0-9_])?$/;
const NUMBER_PATTERN = /^\d+$/;
// Without leading zeros: they may be read as octal or refused.
const OCTET_PATTERN = /^(0|[1-9]\d{0,2})$/;
const PREFIX_PATTERN = /^(0|[1-9]\d{0,2})$/;
const PORT_PATTERN = /^[1-9]\d{0,4}$/;
const HEX_GROUP_PATTERN = /^[0-9A-Fa-f]{1,4}$/;
const MAX_PORT = 65535;

/** A key of 32 bytes in base64: 43 characters of the alphabet and one `=`. */
export const isWireguardKey = (value: unknown): value is string => {
  return typeof value === 'string' && KEY_PATTERN.test(value);
};

export const isWireguardPort = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_PORT;
};

const isIpv4 = (value: string): boolean => {
  const parts = value.split('.');

  const isOctet = (part: string): boolean => OCTET_PATTERN.test(part) && Number(part) <= 255;

  return parts.length === 4 && parts.every(isOctet);
};

// A numeric last label would make the name look like a broken IPv4 address. One dot at the end is allowed.
const isHostname = (host: string): boolean => {
  const value = host.endsWith('.') ? host.slice(0, -1) : host;
  const labels = value.split('.');
  const last = labels[labels.length - 1] ?? '';

  return value.length <= 253 && !NUMBER_PATTERN.test(last) && labels.every((label) => LABEL_PATTERN.test(label));
};

// The count of 16-bit groups in a part of an IPv6 address, or `null` when the part is malformed.
const countIpv6Groups = (part: string, mayEndWithIpv4: boolean): number | null => {
  if (part === '') {
    return 0;
  }

  const groups = part.split(':');
  let count = 0;

  for (const [index, group] of groups.entries()) {
    if (mayEndWithIpv4 && index === groups.length - 1 && group.includes('.')) {
      if (!isIpv4(group)) {
        return null;
      }

      count += 2;
    } else if (HEX_GROUP_PATTERN.test(group)) {
      count += 1;
    } else {
      return null;
    }
  }

  return count;
};

const isIpv6 = (value: string): boolean => {
  const halves = value.split('::');

  if (halves.length > 2) {
    return false;
  }

  if (halves.length === 1) {
    return countIpv6Groups(value, true) === 8;
  }

  const head = countIpv6Groups(halves[0] ?? '', false);
  const tail = countIpv6Groups(halves[1] ?? '', true);

  return head !== null && tail !== null && head + tail <= 7;
};

/** `host:port`: a name, an IPv4 address, or an IPv6 address in brackets; the port is 1..65535. */
export const isWireguardEndpoint = (value: unknown): value is string => {
  if (typeof value !== 'string') {
    return false;
  }

  const bracketed = /^\[([^\]]+)\]:(.+)$/.exec(value);

  if (bracketed) {
    return isIpv6(bracketed[1] ?? '') && PORT_PATTERN.test(bracketed[2] ?? '') && Number(bracketed[2]) <= MAX_PORT;
  }

  const separator = value.lastIndexOf(':');
  const host = value.slice(0, separator);
  const port = value.slice(separator + 1);

  return separator > 0
    && !host.includes(':')
    && PORT_PATTERN.test(port)
    && Number(port) <= MAX_PORT
    && (isIpv4(host) || isHostname(host));
};

const isDottedMask = (value: string): boolean => {
  if (!isIpv4(value)) {
    return false;
  }

  const bits = value.split('.').reduce((sum, part) => sum * 256 + Number(part), 0);

  // The inverted mask plus one is a power of two when the ones are in one piece.
  return Number.isInteger(Math.log2(2 ** 32 - bits));
};

const isPrefix = (value: string, max: number): boolean => PREFIX_PATTERN.test(value) && Number(value) <= max;

const toDottedMask = (prefix: number): string => {
  const bits = 2 ** 32 - 2 ** (32 - prefix);

  return [24, 16, 8, 0].map((shift) => Math.floor(bits / 2 ** shift) % 256).join('.');
};

/**
 * An allowed address in the form the device saves: IPv4 with a dotted mask, IPv6 in lower case with a prefix length.
 * IPv4 with a prefix length is accepted too. `null` when it is not an address with a mask.
 */
export const normalizeWireguardAddress = (address: unknown, mask: unknown): {address: string; mask: string} | null => {
  if (typeof address !== 'string' || typeof mask !== 'string') {
    return null;
  }

  if (isIpv4(address)) {
    const dotted = isPrefix(mask, 32) ? toDottedMask(Number(mask)) : mask;

    return isDottedMask(dotted) ? {address, mask: dotted} : null;
  }

  return isIpv6(address) && isPrefix(mask, 128) ? {address: address.toLowerCase(), mask} : null;
};
