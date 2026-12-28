import type {RciQuery} from '@rci-tools/core';
import {findDeviceEntity, interlayerLists} from '../collection';
import type {IpvcField, IpvcModel} from '../fields';
import {NETWORK_ROLE} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {DslEntity} from '../entity/dsl/dsl.entity';
import {IpvcEntity} from '../entity/dsl/ipvc.entity';

export class DslLink extends Capability<'dsl'> {
  public static readonly key = 'dsl';
  protected readonly entity: InterfaceEntity;
  protected readonly deps: {ipvc: IpvcField | null};

  constructor(entity: InterfaceEntity, deps: {ipvc: IpvcField | null}) {
    super();

    this.entity = entity;
    this.deps = deps;
  }

  public getParentDslEntity(): DslEntity | null {
    const id = this.entity.ctx.getParentDslInterface();
    const parent = findDeviceEntity(this.entity, id);

    return parent instanceof DslEntity ? parent : null;
  }

  public getInetIpvc(): IpvcEntity | DslEntity | null {
    const ipvcList = interlayerLists(this.entity).ipvc;
    const inetIpvc = ipvcList.find((item) => item.role === String(NETWORK_ROLE.INET));

    if (!inetIpvc) {
      this.entity.ctx.logger.warning('DslLink.getInetIpvc: "inet" ipvc not found!', ipvcList);

      return null;
    }

    const entity = findDeviceEntity(this.entity, inetIpvc.id);

    return entity instanceof IpvcEntity || entity instanceof DslEntity ? entity : null;
  }

  public makeIpvcQueries(ipvcModel: IpvcModel): RciQuery[] {
    if (!this.deps.ipvc) {
      this.entity.ctx.logger.warning(`DslLink.makeIpvcQueries: the "${this.entity.name}" entity's ipvc is null`);

      return [];
    }

    const parent = this.getParentDslEntity();

    if (!parent) {
      this.entity.ctx.logger.warning(`DslLink.makeIpvcQueries: parent DSL entity for "${this.entity.name}" is missing`);

      return [];
    }

    return this.deps.ipvc.makeIpvcQueries(parent.name, ipvcModel);
  }
}
