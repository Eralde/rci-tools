import * as _ from 'lodash-es';
import {Igmp} from '../../capabilities/igmp';
import {Include} from '../../capabilities/include';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {InterlayerDeletable, segmentCreation} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import {
  type EntityDto,
  type EntityLabelData,
  type InterfaceEntityType,
  NDM_INTERLAYER_NAME,
} from '../../entity-model.types';
import type {ModelContext} from '../../context';
import {IsegField} from '../../fields/iseg';
import {MacAddressField} from '../../fields';
import {type AccessPointEntity, isAccessPointEntity} from '../wifi/access-point.entity';
import {EthernetProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';

export class SegmentEntity extends InterfaceEntity {
  public static readonly NDM_INTERLAYER = NDM_INTERLAYER_NAME.ISEG;
  public static readonly creation = segmentCreation;

  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly include = this.use(new Include(this));
  public readonly mac = new MacAddressField(this);
  public readonly iseg = new IsegField(this);
  public readonly lifecycle = this.use(new InterlayerDeletable(this, SegmentEntity.NDM_INTERLAYER));

  constructor(dto: EntityDto, NDM: ModelContext) {
    super(dto, NDM);
    this.plugProcessor(EthernetProcessor);
  }

  public isHomeSegment(): boolean {
    return this.name === this.NDM.HOME_SEGMENT_ID || this.rename === this.NDM.HOME_SEGMENT_ID;
  }

  public getAccessPoints(): AccessPointEntity[] {
    return this.include.getIncludedEntities().filter(isAccessPointEntity);
  }

  public override getLabelData(): EntityLabelData {
    const description = this.description.readConfig();

    if (this.name === this.NDM.HOME_SEGMENT_ID && description === this.NDM.LAN_DESCRIPTION) {
      return {labelL10n: 'interface-translation.Home'};
    }

    if (this.rename === this.NDM.GUEST && description === this.NDM.GUEST_DESCRIPTION) {
      return {labelL10n: 'interface-translation.Guest'};
    }

    return super.getLabelData();
  }
}

export const isSegmentEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is SegmentEntity => {
  return _.has(entity, 'dto.sc.iseg');
};
