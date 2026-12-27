import type {RciQuery} from '@rci-tools/core';
import type {InterfaceEntityType} from '../entity-model.types';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {IncludeListField} from '../fields/list/include.list.field';

export interface IncludeItem {
  interface: string;
}

export class Include extends Capability<'include'> {
  public static readonly key = 'include';
  protected readonly entity: InterfaceEntity;
  protected readonly list: IncludeListField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.list = new IncludeListField(entity);
  }

  public readConfig(): IncludeItem[] {
    return this.list.readConfig();
  }

  public getScalarList(): string[] {
    return this.list.getScalarList();
  }

  public setScalarList(names: string[]): RciQuery[] {
    return this.list.setScalarList(names);
  }

  public addOne(item: IncludeItem): RciQuery[] {
    return this.list.addOne(item);
  }

  public deleteOne(item: IncludeItem): RciQuery[] {
    return this.list.deleteOne(item);
  }

  public getIncludedEntities(): InterfaceEntityType[] {
    const idList = this.readConfig().map((item) => item.interface);

    return this.entity.deviceEntities.filter((entity) => idList.includes(entity.name));
  }
}
