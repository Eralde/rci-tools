import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {CompositeField} from '../_composite.field';
import {IP_ADDRESS} from './ip.constants';
import {type GenericObject, IP_MASK_SINGLE, IP_SUBNET_MASK_CLASS_C, NO_COMMAND} from '../../rci';

export interface AddressConfigModel {
  address: string;
  mask: string; // always will be '255.255.255.255' or '' for tunnels
  dhcp: boolean; // meaningless for tunnels
}

export class Ipv4AddressField extends CompositeField<AddressConfigModel> {
  protected override readonly requiredMembers = ['address', 'mask', 'dhcp'] as const;

  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, IP_ADDRESS);
  }

  public override readConfig(): AddressConfigModel {
    const ipConfiguration = this.entity.dto.sc['ip'] as {
      address?: {address?: string | null; mask?: string | null; dhcp?: unknown} | null;
    } | null | undefined;
    const addressBlock = ipConfiguration?.address;
    const dhcp = _.has(addressBlock, 'dhcp');

    return {
      address: addressBlock?.address ?? '',
      mask: addressBlock?.mask ?? '',
      dhcp,
    };
  }

  public getDefaultValue(): AddressConfigModel {
    return {
      address: '',
      mask: '',
      dhcp: false,
    };
  }

  public override writeConfig(model: AddressConfigModel): RciQuery[] {
    if (this.areValuesEqual(this.configValue, model)) {
      return [];
    }

    if (model?.dhcp === true && !this.entity.hasTrait('EthernetIp')) {
      this.warnNoDhcp();

      return [];
    }

    return super.writeConfig(model);
  }

  public override patchConfig(changes: Partial<AddressConfigModel>): RciQuery[] {
    if (changes?.dhcp === true && !this.entity.hasTrait('EthernetIp')) {
      const saved = this.configValue;
      const given = _.pick(_.omitBy(changes, _.isNil), ['address', 'mask', 'dhcp']);
      const merged = {...saved, ...given} as AddressConfigModel;

      if (this.areValuesEqual(saved, merged)) {
        return [];
      }

      this.warnNoDhcp();

      return [];
    }

    return super.patchConfig(changes);
  }

  protected override getValueChangingQuery(model: AddressConfigModel): RciQuery[] {
    const address = model.address;
    const mask = model.mask || IP_SUBNET_MASK_CLASS_C;
    const dhcp = model.dhcp;

    // Many interfaces without the `EthernetIp` trait have a mock
    // `interface ip address dhcp` command which just
    // throws an error. To avoid such errors, this method
    // has a separate branch for those interfaces.
    if (!this.entity.hasTrait('EthernetIp')) {
      const queryData = address
        ? [NO_COMMAND, {address, mask: model.mask || IP_MASK_SINGLE}]
        : [NO_COMMAND];

      return makeConfigurationQueries(
        this.entity.name,
        IP_ADDRESS,
        queryData,
      );
    }

    let data: GenericObject;

    if (model.address) {
      data = {
        // dhcp === true --> start DHCP client, but preserve static fallback IP
        // dhcp === false --> stop DHCP client (manual IP configuration)
        dhcp,
        address,
        mask,
      };
    } else {
      data = {
        ...NO_COMMAND, // Clear static IP

        // dhcp === true --> start DHCP client
        // dhcp === false --> stop DHCP client ("No IP")
        dhcp,
      };
    }

    const addressQuery = _.set({}, IP_ADDRESS, data);

    return makeConfigurationQueries(
      this.entity.name,
      [addressQuery],
    );
  }

  private warnNoDhcp(): void {
    this.entity.ctx.logger.warning(
      `${this.entity.name}, ${this.constructor.name}: dhcp needs the EthernetIp trait; no queries returned`,
    );
  }
}
