import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {interlayerLists} from '../../collection';
import type {IpoeEntity} from '../../entity/ethernet/ipoe.entity';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import type {MinimalIpoeModel, NetworkIpoeModel} from './ipoe.types';
import {INTERLAYER_NAME, type IpoeListItem} from '../../entity-model.types';
import {CompositeField} from '../_composite.field';
import {type InterfaceIpoeConfiguration, NETWORK_ROLE, type NetworkRole, StringHelper} from '../../rci';

/** A role is replaced whole: given without `vlans`, it loses its VLANs. */
export class IpoeField extends CompositeField<NetworkIpoeModel, IpoeEntity> {
  protected override readonly requiredMembers = ['inet', 'iptv', 'voip'] as const;

  private readonly ipoeConfiguration: IpoeListItem;

  constructor(
    entity: IpoeEntity,
  ) {
    super(entity, '');

    const ipoeConfiguration = interlayerLists(this.entity).ipoe.find((item) => item.id === this.entity.name);

    if (!ipoeConfiguration) {
      throw new Error(`NetworkIpoeField: can't find matching 'ipoe' object for ${this.entity.name}`);
    }

    this.ipoeConfiguration = ipoeConfiguration;
  }

  public static getFullIpoeConfiguration(ipoe: MinimalIpoeModel): InterfaceIpoeConfiguration {
    const getStringValue = (path: string): string => _.get(ipoe, path, []).join(',');

    return {
      'inet-port': getStringValue('inet.ports'),
      'inet-vlan': getStringValue('inet.vlans'),
      'iptv-port': getStringValue('iptv.ports'),
      'iptv-vlan': getStringValue('iptv.vlans'),
      'voip-port': getStringValue('voip.ports'),
      'voip-vlan': getStringValue('voip.vlans'),
    };
  }

  public getDefaultValue(): NetworkIpoeModel {
    return {
      inet: {ports: [], vlans: []},
      iptv: {ports: [], vlans: []},
      voip: {ports: [], vlans: []},
    };
  }

  public getVlanListByRole(role: Exclude<NetworkRole, typeof NETWORK_ROLE.MISC>): number[] {
    const config = this.readConfig();

    if (role === NETWORK_ROLE.INET) {
      return config.inet.vlans;
    }

    if (role === NETWORK_ROLE.VOIP) {
      return config.voip.vlans;
    }

    return config.iptv.vlans;
  }

  public override readConfig(): NetworkIpoeModel {
    return {
      inet: {
        ports: StringHelper.stringToPortsArray(this.ipoeConfiguration['inet-port']),
        vlans: StringHelper.stringToNumberArray(this.ipoeConfiguration['inet-vlan']),
      },
      voip: {
        ports: StringHelper.stringToPortsArray(this.ipoeConfiguration['voip-port']),
        vlans: StringHelper.stringToNumberArray(this.ipoeConfiguration['voip-vlan']),
      },
      iptv: {
        ports: StringHelper.stringToPortsArray(this.ipoeConfiguration['iptv-port']),
        vlans: StringHelper.stringToNumberArray(this.ipoeConfiguration['iptv-vlan']),
      },
    };
  }

  protected override getValueChangingQuery(ipoe: NetworkIpoeModel): RciQuery[] {
    if ([ipoe.inet, ipoe.iptv, ipoe.voip].some((role) => _.some(role.vlans, _.isNaN))) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: ipoe has a VLAN range the package cannot write; no queries returned`,
      );

      return [];
    }

    const ipoeData = IpoeField.getFullIpoeConfiguration(ipoe);

    return makeConfigurationQueries(this.entity.name, INTERLAYER_NAME.IPOE, ipoeData);
  }
}
