import {isRecord} from './reply.utils';
import type {InterfaceRead, InterfaceTarget} from './interface-read';

export type InterfaceRrdAttribute = 'txspeed' | 'rxspeed';

/** RRD ticks from `show interface rrd`; tick parsing belongs to the consumer. */
export const interfaceRrd = (
  attribute: InterfaceRrdAttribute,
  detail: number = 0,
): InterfaceRead<InterfaceTarget, Readonly<Record<string, unknown>>, 'show.interface.rrd'> => ({
  kind: 'measurement',
  query: (target) => ({
    path: 'show.interface.rrd',
    data: {name: target.name, detail, attribute},
  }),
  parse: (reply) => (isRecord(reply) ? reply : null),
});
