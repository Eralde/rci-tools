import * as _ from 'lodash-es';
import {Roles} from '../../capabilities/roles';
import type {ModelContext} from '../../context';
import type {InterfaceCollection} from '../../collection';
import {ChannelField, StringField} from '../../fields';
import type {EntityDto, InterfaceEntityType} from '../../entity-model.types';
import {WIFI_MASTER_ID} from '../../entity-model.constants';
import {ENTITY_STATUS, type EntityStatusInfo, STATUS_TYPE, WifiProcessor} from '../../entity-status';
import {WIFI_BAND, type WifiBand} from '../../rci';
import {InterfaceEntity} from '../interface.entity';

export class WifiMasterEntity extends InterfaceEntity {
  public readonly roles: Roles = this.use(new Roles(this));
  public readonly standard = new StringField(this, 'compatibility.0.annex');
  public readonly channelWidth = new StringField(this, 'channel.width');
  public readonly channel = new ChannelField(this);

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(WifiProcessor);
  }

  public band(): WifiBand {
    return this.name === WIFI_MASTER_ID ? WIFI_BAND.BAND_2_GHZ : WIFI_BAND.BAND_5_GHZ;
  }

  public getRemainingDfsCheckDuration(): number {
    return Number(_.get(this.dto.show, 'dfs.cac', 0));
  }

  public override getStatus(): EntityStatusInfo {
    const statusInfo = super.getStatus();

    if (statusInfo.status === ENTITY_STATUS.DISABLED) {
      return {kind: 'pending', status: ENTITY_STATUS.WIFI_MASTER_OFF, type: STATUS_TYPE.INFO};
    }

    return statusInfo;
  }
}

export const isWifiMasterEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is WifiMasterEntity => {
  return entity instanceof WifiMasterEntity;
};
