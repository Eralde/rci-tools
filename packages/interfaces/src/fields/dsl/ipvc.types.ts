import {type NetworkRole} from '../../rci';

export interface IpvcModel {
  role: NetworkRole;
  vpi: string;
  vci: string;
  encapsulation: string;
  vlan: string;
  ports: string[];
  vlanOverPvc: boolean;
}
