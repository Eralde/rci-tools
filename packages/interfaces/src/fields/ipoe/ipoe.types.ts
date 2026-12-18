import * as _ from 'lodash-es';

export interface NetworkIpoeRole {
  ports: string[];
  vlans: number[];
}

export interface NetworkIpoeModel {
  inet: NetworkIpoeRole;
  iptv: NetworkIpoeRole;
  voip: NetworkIpoeRole;
}

export type MinimalIpoeModel = Partial<NetworkIpoeModel> & {inet: {ports: string[]}};

export const isMinimalIpoeModel = (o: unknown): o is MinimalIpoeModel => {
  if (!_.has(o, 'inet')) {
    return false;
  }

  const inet = (o as Record<string, unknown>)['inet'];
  const ports = (inet as Record<string, unknown> | null | undefined)?.['ports'];

  return _.isArray(ports) && _.isString(ports[0]);
};
