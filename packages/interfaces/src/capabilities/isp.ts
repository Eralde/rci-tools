import * as _ from 'lodash-es';
import {IpGlobalField} from '../fields/ip/ip.global.field';
import {StandbyField} from '../fields/standby.field';
import {custom} from '../fields/requirements';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData} from '../entity-model.types';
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
        requires: [custom(() => _.has(entity.dto, 'show.global'))],
      },
    );
    this.standby = new StandbyField(entity);
  }

  public getPriority(): number {
    return Number(showData(this.entity.dto)?.priority ?? -1);
  }

  public isDefaultGateway(): boolean {
    return Boolean(showData(this.entity.dto)?.defaultgw)
      || this.entity.getIp46Children().some((child) => {
        return Boolean(showData(child.dto)?.defaultgw);
      });
  }
}
