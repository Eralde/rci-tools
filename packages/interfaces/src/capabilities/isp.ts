import * as _ from 'lodash-es';
import {IpGlobalField, StandbyField, custom} from '../fields';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
import {toNumber} from '../reads/reply.utils';
import type {Ipv4} from './ipv4';

export class Isp extends Capability<'isp'> {
  public static readonly key = 'isp';
  protected readonly entity: InterfaceEntity;
  protected readonly deps: {ip: Ipv4};
  public readonly global: IpGlobalField;
  public readonly standby: StandbyField;

  constructor(entity: InterfaceEntity, deps: {ip: Ipv4}) {
    super();

    this.entity = entity;
    this.deps = deps;
    this.global = new IpGlobalField(
      entity,
      {
        requires: [
          custom(() => _.has(entity.dto, 'show.global')),
          custom(() => entity.ctx.isInRouterMode()),
        ],
      },
    );
    this.standby = new StandbyField(entity);
  }

  public getCurrentPriority(): number | null {
    return toNumber(showData(this.entity.dto)?.priority);
  }

  public isDefaultGateway(): boolean {
    return Boolean(showData(this.entity.dto)?.defaultgw)
      || this.entity.getIp46Children().some((child) => {
        return Boolean(showData(child.dto)?.defaultgw);
      });
  }
}
