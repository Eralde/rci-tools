import * as _ from 'lodash-es';
import {IpGlobalField} from '../fields/ip/ip.global.field';
import {custom} from '../fields/requirements';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import type {Ipv4} from './ipv4';

export class Isp extends Capability<'isp'> {
  public static readonly key = 'isp';
  protected readonly entity: InterfaceEntity;
  protected readonly deps: {ip: Ipv4};
  public readonly global: IpGlobalField;

  constructor(entity: InterfaceEntity, deps: {ip: Ipv4}) {
    super();
    this.entity = entity;
    this.deps = deps;
    this.global = new IpGlobalField(entity, {
      requires: [custom(() => _.has(entity.dto, 'show.global'))],
    });
  }

  public getPriority(): number {
    return Number(_.get(this.entity.dto, 'show.priority', -1));
  }

  public isDefaultGateway(): boolean {
    return Boolean(_.get(this.entity.dto, 'show.defaultgw'))
      || this.entity.getIp46Children().some((child) => _.get(child.dto, 'show.defaultgw'));
  }
}
