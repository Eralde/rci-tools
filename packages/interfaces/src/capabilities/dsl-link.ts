import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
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
    const id = this.entity.NDM.getParentDslInterface();

    return this.entity.deviceEntities.find((item) => item.name === id) as DslEntity;
  }

  public getInetIpvc(): IpvcEntity | null {
    const inetIpvc = this.entity.dto.allIpvc.find((item) => _.get(item, 'role') === String(NDM_NETWORK_ROLE.INET));

    if (!inetIpvc) {
      this.entity.NDM.logger.warning('DslLink.getInetIpvc: "inet" ipvc not found!', this.entity.dto.allIpvc);

      return null;
    }

    return this.entity.deviceEntities.find((item) => item.name === inetIpvc.id) as IpvcEntity | undefined ?? null;
  }

  public makeIpvcQueries(ipvcModel: IpvcModel): RciQuery[] {
    if (!this.deps.ipvc) {
      this.entity.NDM.logger.warning(`DslLink.makeIpvcQueries: the "${this.entity.name}" entity's ipvc is null`);

      return [];
    }

    return this.deps.ipvc.makeIpvcQueries(this.getParentDslEntity().name, ipvcModel);
  }
}
