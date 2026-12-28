import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {InterfaceEntity} from '../entity/interface.entity';
import {Capability} from '../capability';
import {MacAddressField} from '../fields/mac.address.field';

export class Mac extends Capability<'mac'> {
  public static readonly key = 'mac';
  protected readonly entity: InterfaceEntity;
  public readonly address: MacAddressField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.address = new MacAddressField(entity);
  }

  public makeCloneQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'mac', {clone: {}});
  }
}
