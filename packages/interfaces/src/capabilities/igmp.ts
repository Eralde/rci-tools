import {BooleanField} from '../fields';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';

export class Igmp extends Capability<'igmp'> {
  public static readonly key = 'igmp';
  protected readonly entity: InterfaceEntity;
  public readonly upstream: BooleanField;
  public readonly downstream: BooleanField;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.upstream = new BooleanField(entity, 'igmp.upstream');
    this.downstream = new BooleanField(entity, 'igmp.downstream');
  }
}
