import type {RciQuery} from '@rci-tools/core';

export type InterfaceRrdAttribute = 'txspeed' | 'rxspeed';

/** Builds one `show interface rrd` query. RRD reply parsing belongs to the consumer. */
export const interfaceRrdQuery = (
  name: string,
  attribute: InterfaceRrdAttribute,
  detail: number = 0,
): RciQuery<'show.interface.rrd'> => {
  return {
    path: 'show.interface.rrd',
    data: {name, detail, attribute},
  };
};
