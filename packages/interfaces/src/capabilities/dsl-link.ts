import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {findDeviceEntity, interlayerLists} from '../collection';
import type {IpvcField, IpvcModel} from '../fields';
import {NDM_NETWORK_ROLE} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import type {DslEntity} from '../entity/dsl/dsl.entity';
import type {IpvcEntity} from '../entity/dsl/ipvc.entity';

export class DslLink extends Capability<'dsl'> {
  public static readonly key = 'dsl';
  protected readonly entity: InterfaceEntity;
  protected readonly deps: {ipvc: IpvcField | null};

  constructor(entity: InterfaceEntity, deps: {ipvc: IpvcField | null}) {
    super();
    this.entity = entity;
    this.deps = deps;
  }

  public getParentDslEntity(): DslEntity {
    const id = this.entity.ctx.getParentDslInterface();

    return findDeviceEntity(this.entity, id) as DslEntity;
  }

  public getInetIpvc(): IpvcEntity | null {
    const ipvcList = interlayerLists(this.entity).ipvc;
    const inetIpvc = ipvcList.find((item) => _.get(item, 'role') === String(NDM_NETWORK_ROLE.INET));

    if (!inetIpvc) {
      this.entity.ctx.logger.warning('DslLink.getInetIpvc: "inet" ipvc not found!', ipvcList);

      return null;
    }

    return findDeviceEntity(this.entity, inetIpvc.id) as IpvcEntity | null;
  }

  public makeIpvcQueries(ipvcModel: IpvcModel): RciQuery[] {
    if (!this.deps.ipvc) {
      this.entity.ctx.logger.warning(`DslLink.makeIpvcQueries: the "${this.entity.name}" entity's ipvc is null`);

      return [];
    }

    return this.deps.ipvc.makeIpvcQueries(this.getParentDslEntity().name, ipvcModel);
  }
}
