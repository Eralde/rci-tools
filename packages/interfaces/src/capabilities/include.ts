import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {InterfaceEntityType} from '../entity-model.types';
import {NO_COMMAND} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';

export interface NdmIncludeItem {
  interface: string;
}

export class Include extends Capability<'include'> {
  public static readonly key = 'include';
  protected readonly entity: InterfaceEntity;

  constructor(entity: InterfaceEntity) {
    super();
    this.entity = entity;
  }

  public getIncludedEntities(): InterfaceEntityType[] {
    const includeList = _.get(this.entity.dto, 'sc.include', []) as NdmIncludeItem[];
    const idList = includeList.map((item) => item.interface);

    return this.entity.deviceEntities.filter((entity) => idList.includes(entity.name));
  }

  public getIncludeQueries(interfaceId: string): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'include', {interface: interfaceId});
  }

  public getExcludeQueries(interfaceId: string): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'include', {interface: interfaceId, ...NO_COMMAND});
  }
}
