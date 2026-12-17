import * as _ from 'lodash-es';
import type {ModelContext} from '../context';
import {interlayerLists, type InterfaceCollection} from '../collection';
import {Roles} from '../capabilities/roles';
import {
  type EntityDto,
  type InterfaceEntityType,
  NDM_INTERFACE_TYPE,
  type NdmRciIpoeListItem,
} from '../entity-model.types';
import {ENTITY_STATUS, type EntityStatusInfo, EthernetProcessor, STATUS_TYPE} from '../entity-status';
import {type GenericObject, NDM_NETWORK_ROLE, type NdmNetworkRole} from '../rci';
import {InterfaceEntity} from './interface.entity';

class PortRoles extends Roles {
  protected readonly label: string;

  constructor(entity: InterfaceEntity, label: string) {
    super(entity);
    this.label = label;
  }

  public override getRoles(): NdmNetworkRole[] {
    if (_.has(this.entity.dto, 'sc.role')) {
      const roleList: GenericObject[] = _.get(this.entity.dto, 'sc.role', []) as GenericObject[];

      return _.map(roleList, (item) => (_.isString(item) ? item : item['role']) as NdmNetworkRole);
    }

    const ipvcOwner = _.find(interlayerLists(this.entity).ipvc, (ipvc) => ipvc.port.includes(this.label));

    if (ipvcOwner) {
      return [ipvcOwner.role];
    }

    const ipoeOwner = this.getIpoeOwner();

    return ipoeOwner ? [NDM_NETWORK_ROLE.INET] : [];
  }

  public override getRoleOwner(): InterfaceEntityType | null {
    if (_.has(this.entity.dto, 'sc.role')) {
      const ifor = String(_.get(this.entity.dto, 'sc.role[0].ifor', ''));

      return this.entity.getEntityByName(ifor);
    }

    const ipvcOwner = _.find(interlayerLists(this.entity).ipvc, (ipvc) => ipvc.port.includes(this.label));

    if (ipvcOwner) {
      return this.entity.getEntityByName(ipvcOwner.id);
    }

    const ipoeOwner = _.find(interlayerLists(this.entity).ipoe, (ipoe) => ipoe['inet-port'] === this.label);

    return ipoeOwner ? this.entity.getEntityByName(ipoeOwner.id) : null;
  }

  public override hasRoleOwner(): boolean {
    return this.getRoleOwner() !== null;
  }

  private getIpoeOwner(): NdmRciIpoeListItem | null {
    return _.find(interlayerLists(this.entity).ipoe, (ipoe) => {
      return ipoe['inet-port'] === this.label
        || ipoe['iptv-port'].includes(this.label)
        || ipoe['voip-port'].includes(this.label);
    }) ?? null;
  }
}

export class PortEntity extends InterfaceEntity {
  public static readonly NDM_TYPE = NDM_INTERFACE_TYPE.Port;
  protected readonly label: string = _.get(this.dto, 'show.label', '');
  public readonly roles: PortRoles = this.use(new PortRoles(this, this.label));

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  public isCablePlugged(): boolean {
    return this.status.link;
  }

  public getSwitchId(): string {
    return this.name.split('/')[0] ?? '';
  }

  public getLabel(): string {
    return this.label;
  }

  public isSfpPort(): boolean {
    return _.has(this.dto.show, 'sfp');
  }

  public isComboPort(): boolean {
    return !!_.get(this.dto.show, 'sfp.combo');
  }

  public isSfpTransceiverActive(): boolean {
    return _.get(this.dto.show, 'sfp.transceiver') === 'external';
  }

  public isWanPort(): boolean {
    return this.roles.getRoles().includes(NDM_NETWORK_ROLE.INET);
  }

  public override getStatus(): EntityStatusInfo {
    const statusInfo = this.statusProcessor.getStatus();

    if (statusInfo.status === ENTITY_STATUS.DISABLED) {
      return {
        kind: 'pending',
        type: STATUS_TYPE.WARNING,
        status: ENTITY_STATUS.FAIL_PORT_DISABLED,
      };
    }

    return statusInfo;
  }
}

export const isPortEntity = (entity: InterfaceEntityType | InterfaceEntity): entity is PortEntity => {
  return entity.type === NDM_INTERFACE_TYPE.Port;
};
