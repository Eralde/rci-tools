import * as _ from 'lodash-es';
import {Igmp} from '../../capabilities/igmp';
import {Include} from '../../capabilities/include';
import {Ipv4} from '../../capabilities/ipv4';
import {Ipv6} from '../../capabilities/ipv6';
import {InterlayerDeletable, segmentCreation} from '../../capabilities/lifecycle';
import {Roles} from '../../capabilities/roles';
import {
  type EntityDto,
  type InterfaceEntityType,
  INTERLAYER_NAME,
} from '../../entity-model.types';
import {KNOWN_COMPONENT, KNOWN_FEATURE, type ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {IsegField} from '../../fields/iseg';
import {MacAddressField, StringField} from '../../fields';
import {component, feature} from '../../fields/requirements';
import {type AccessPointEntity, isAccessPointEntity} from '../wifi/access-point.entity';
import {EthernetProcessor} from '../../entity-status';
import {InterfaceEntity} from '../interface.entity';
import {HOME_SEGMENT_ID} from '../../entity-model.constants';

const WPA_EAP_SETTINGS_PATH = 'wpa-eap.radius';
const WPA_EAP_SERVER_PATH = `${WPA_EAP_SETTINGS_PATH}.server`;
const WPA_EAP_SERVER_ADDRESS_PATH = `${WPA_EAP_SERVER_PATH}.address`;
const WPA_EAP_SERVER_PORT_PATH = `${WPA_EAP_SERVER_PATH}.port`;
const WPA_EAP_SERVER_SECRET_PATH = `${WPA_EAP_SETTINGS_PATH}.secret`;

export class SegmentEntity extends InterfaceEntity {
  public static readonly DEVICE_INTERLAYER = INTERLAYER_NAME.ISEG;
  public static readonly creation = segmentCreation;

  public readonly roles: Roles = this.use(new Roles(this));
  public readonly ip = this.use(new Ipv4(this));
  public readonly igmp = this.use(new Igmp(this));
  public readonly ipv6 = this.use(new Ipv6(this));
  public readonly include = this.use(new Include(this));
  public readonly mac = new MacAddressField(this);
  public readonly iseg = new IsegField(this);
  public readonly iappKey = new StringField(this, 'iapp.key', {requires: [feature(KNOWN_FEATURE.WIFI_FT)]});
  public readonly radiusServerAddress = new StringField(
    this,
    WPA_EAP_SERVER_ADDRESS_PATH,
    {
      requires: [component(KNOWN_COMPONENT.WPA_EAP)],
    },
  );
  public readonly radiusServerPort = new StringField(
    this,
    WPA_EAP_SERVER_PORT_PATH,
    {
      requires: [component(KNOWN_COMPONENT.WPA_EAP)],
    },
  );
  public readonly radiusSecret = new StringField(
    this,
    WPA_EAP_SERVER_SECRET_PATH,
    {
      requires: [component(KNOWN_COMPONENT.WPA_EAP)],
    },
  );
  public readonly lifecycle = this.use(new InterlayerDeletable(this, SegmentEntity.DEVICE_INTERLAYER));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  public isHomeSegment(): boolean {
    return this.name === HOME_SEGMENT_ID || this.rename === HOME_SEGMENT_ID;
  }

  public getAccessPoints(): AccessPointEntity[] {
    return this.include.getIncludedEntities().filter(isAccessPointEntity);
  }
}

export const isSegmentEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is SegmentEntity => {
  return _.has(entity, 'dto.sc.iseg');
};
