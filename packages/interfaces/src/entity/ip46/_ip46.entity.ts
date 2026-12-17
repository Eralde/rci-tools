import * as _ from 'lodash-es';
import {Creatable} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import type {EntityDto} from '../../entity-model.types';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {ZERO_IP} from '../../rci';
import {InterfaceEntity} from '../interface.entity';

export abstract class Ip46Entity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
  }

  public abstract getCurrentSource(): string;
  public abstract getCurrentDestination(): string;

  public isConnected(): boolean {
    const status = this.dto.show;

    return _.has(status, 'address')
      && status?.address !== ZERO_IP
      && status?.['connected'] === 'yes';
  }
}
