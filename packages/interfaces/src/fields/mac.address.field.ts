import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {NO_COMMAND} from '../rci';
import {BaseField} from './_base.field';

/**
 * The address in effect. The device may keep a factory address beside {mac}; it takes over when {mac} is cleared,
 * and it cannot be cleared itself.
 */
export type MacAddress =
  | {mac: string; factory?: never}
  | {factory: {lan: true} | {wan: true}; mac?: never}
  | {mac?: never; factory?: never};

const isFactoryAddress = (value: unknown): value is {lan: true} | {wan: true} => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const keys = Object.keys(value);
  const factory = value as {lan?: unknown; wan?: unknown};

  return keys.length === 1 && (factory.lan === true || factory.wan === true);
};

const readAddressForm = (model: unknown): MacAddress | null => {
  if (!_.isPlainObject(model)) {
    return null;
  }

  const given = _.omitBy(model as object, _.isNil) as {mac?: unknown; factory?: unknown};

  if (_.isEmpty(model) || _.isEqual(given, {mac: ''})) {
    return {};
  }

  if (Object.keys(given).length !== 1) {
    return null;
  }

  if (typeof given.mac === 'string') {
    return {mac: given.mac};
  }

  return isFactoryAddress(given.factory) ? {factory: given.factory} : null;
};

export class MacAddressField extends BaseField<MacAddress> {
  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, 'mac.address');
  }

  public getDefaultValue(): MacAddress {
    return {};
  }

  public override readConfig(): MacAddress {
    const macConfiguration = this.entity.dto.sc['mac'] as {address?: unknown} | null | undefined;
    const address = macConfiguration?.address;

    if (typeof address !== 'object' || address === null || Array.isArray(address)) {
      return {};
    }

    const saved = address as {mac?: unknown; factory?: unknown};

    if (typeof saved.mac === 'string') {
      return {mac: saved.mac};
    }

    if (isFactoryAddress(saved.factory)) {
      return {factory: saved.factory};
    }

    return {};
  }

  public override writeConfig(model: MacAddress): RciQuery[] {
    const address = readAddressForm(model);

    if (!address) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: mac.address.writeConfig() needs {mac}, {factory} or {}; no queries returned`,
      );

      return [];
    }

    return super.writeConfig(address);
  }

  protected override getValueChangingQuery(address: MacAddress): RciQuery[] {
    const saved = this.readConfig();

    if (address.factory && saved.mac !== undefined) {
      // Clear the manual address first because the device keeps factory and manual values side by side.
      return makeConfigurationQueries(this.entity.name, 'mac.address', [NO_COMMAND, address]);
    }

    if (address.mac !== undefined || address.factory) {
      return makeConfigurationQueries(this.entity.name, 'mac.address', address);
    }

    if (saved.factory) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: mac.address has no command for clearing a factory address; no queries returned`,
      );

      return [];
    }

    // Clearing a manual value leaves any saved factory address in effect.
    return makeConfigurationQueries(this.entity.name, 'mac.address', NO_COMMAND);
  }
}
