import * as _ from 'lodash-es';
import type {ModelContext} from '../context';
import {interlayerLists, type InterfaceCollection} from '../collection';
// Avoid cycle: fields/iseg imports isPortEntity at runtime while capabilities barrel is evaluating.
// eslint-disable-next-line no-restricted-imports
import {Roles} from '../capabilities/roles';
import {
  type EntityDto,
  type InterfaceEntityType,
  DEVICE_INTERFACE_TYPE,
  showData,
} from '../entity-model.types';
import {ENTITY_STATUS, type EntityStatusInfo, EthernetProcessor, STATUS_TYPE} from '../entity-status';
import {NETWORK_ROLE, StringHelper, type NetworkRole} from '../rci';
import {InterfaceEntity} from './interface.entity';

export interface PortLink {
  speedMbps: number | null;
  duplex: string | null;
  autoNegotiation: boolean | null;
  flowControl: boolean | null;
  eee: boolean | null;
  lastChangeSeconds: number | null;
}

export type PortMedium = 'ethernet' | 'sfp' | null;

export interface PortSfp {
  combo: boolean;
  module: SfpModule | null;
}

export interface SfpModule {
  vendor: string | null;
  partNumber: string | null;
  serialNumber: string | null;
  model: string | null;
  connector: string | null;
  ddmi: SfpDdmi | null;
}

export interface SfpDdmi {
  temperatureC: number | null;
  vccV: number | null;
  txBiasMa: number | null;
  txPowerDbm: number | null;
  rxPowerDbm: number | null;
}

interface RawSfpData {
  'combo'?: unknown;
  'transceiver'?: unknown;
  'vendor'?: unknown;
  'model'?: unknown;
  'connector'?: unknown;
  'temperature'?: unknown;
  'vcc'?: unknown;
  'tx-bias'?: unknown;
  'tx-power'?: unknown;
  'rx-power'?: unknown;
}

interface RawSfpVendor {
  'name'?: unknown;
  'part-number'?: unknown;
  'serial-number'?: unknown;
}

const parseNumber = (value: unknown): number | null => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }

  const parsed = typeof value === 'string' ? Number.parseFloat(value) : value;

  return Number.isFinite(parsed) ? parsed : null;
};

const parseToggle = (value: unknown): boolean | null => {
  if (value === 'on') {
    return true;
  }

  if (value === 'off') {
    return false;
  }

  return null;
};

const portListIncludes = (value: unknown, label: string): boolean => {
  if (typeof value !== 'string' || label.length === 0) {
    return false;
  }

  return value.split(',').some((port) => port.trim() === label);
};

const readSfpModule = (sfp: RawSfpData): SfpModule | null => {
  const vendorData: unknown = sfp.vendor;
  const vendor = _.isPlainObject(vendorData) ? (vendorData as RawSfpVendor) : null;
  const model = StringHelper.readCurrentText(sfp.model);

  if (vendor === null && model === null) {
    return null;
  }

  const hasDdmi = ['temperature', 'vcc', 'tx-bias', 'tx-power', 'rx-power'].some((key) => _.has(sfp, key));

  return {
    vendor: vendor ? StringHelper.readCurrentText(vendor.name) : null,
    partNumber: vendor ? StringHelper.readCurrentText(vendor['part-number']) : null,
    serialNumber: vendor ? StringHelper.readCurrentText(vendor['serial-number']) : null,
    model,
    connector: StringHelper.readCurrentText(sfp.connector),
    ddmi: hasDdmi
      ? {
          temperatureC: parseNumber(sfp.temperature),
          vccV: parseNumber(sfp.vcc),
          txBiasMa: parseNumber(sfp['tx-bias']),
          txPowerDbm: parseNumber(sfp['tx-power']),
          rxPowerDbm: parseNumber(sfp['rx-power']),
        }
      : null,
  };
};

class PortRoles extends Roles {
  protected readonly label: string;

  constructor(entity: InterfaceEntity, label: string) {
    // Role writes were checked on PPTP only.
    super(entity, true);

    this.label = label;
  }

  public override getRoles(): NetworkRole[] {
    if (_.has(this.entity.dto, 'sc.role')) {
      return super.getRoles();
    }

    return this.getInterlayerRole()?.roles ?? [];
  }

  public override getRoleOwner(): InterfaceEntityType | null {
    if (_.has(this.entity.dto, 'sc.role')) {
      const ifor = this.getRoleOwnerName();

      return this.entity.getEntityByName(ifor);
    }

    const owner = this.getInterlayerRole();

    return owner ? this.entity.getEntityByName(owner.ownerName) : null;
  }

  public override hasRoleOwner(): boolean {
    return this.getRoleOwner() !== null;
  }

  private getInterlayerRole(): {ownerName: string; roles: NetworkRole[]} | null {
    const {ipoe, ipvc} = interlayerLists(this.entity);
    const ipvcOwner = _.find(ipvc, (item) => portListIncludes(item.port, this.label));

    if (ipvcOwner) {
      const roles = String(ipvcOwner.role ?? '')
        .split(',')
        .map((role) => role.trim())
        .filter(Boolean) as NetworkRole[];

      return {ownerName: ipvcOwner.id, roles};
    }

    const ipoeOwner = ipoe.find((item) => portListIncludes(item['inet-port'], this.label))
      ?? ipoe.find((item) => {
        return portListIncludes(item['iptv-port'], this.label) || portListIncludes(item['voip-port'], this.label);
      })
      ?? null;

    if (!ipoeOwner) {
      return null;
    }

    const roles: NetworkRole[] = [];

    if (portListIncludes(ipoeOwner['inet-port'], this.label)) {
      roles.push(NETWORK_ROLE.INET);
    }

    if (portListIncludes(ipoeOwner['iptv-port'], this.label)) {
      roles.push(NETWORK_ROLE.IPTV);
    }

    if (portListIncludes(ipoeOwner['voip-port'], this.label)) {
      roles.push(NETWORK_ROLE.VOIP);
    }

    return {ownerName: ipoeOwner.id, roles};
  }
}

export class PortEntity extends InterfaceEntity {
  public static readonly DEVICE_TYPE = DEVICE_INTERFACE_TYPE.Port;
  public readonly label: string = this.getStatusLabel();
  public readonly switchId: string = this.name.split('/')[0] ?? '';
  public readonly roles: PortRoles = this.use(new PortRoles(this, this.label));

  public getCurrentLink(): PortLink {
    const show = showData(this.dto);

    return {
      speedMbps: parseNumber(show?.speed),
      duplex: StringHelper.readCurrentText(show?.duplex),
      autoNegotiation: parseToggle(show?.['auto-negotiation']),
      flowControl: parseToggle(show?.['flow-control']),
      eee: parseToggle(show?.eee),
      lastChangeSeconds: parseNumber(show?.['last-change']),
    };
  }

  public getCurrentMedium(): PortMedium {
    if (!_.has(this.dto.show, 'sfp')) {
      return 'ethernet';
    }

    const sfpData: unknown = showData(this.dto)?.sfp;

    if (!_.isPlainObject(sfpData)) {
      return null;
    }

    const sfp = sfpData as RawSfpData;

    if (sfp.combo !== true) {
      return 'sfp';
    }

    if (sfp.transceiver === 'internal') {
      return 'ethernet';
    }

    if (sfp.transceiver === 'external') {
      return 'sfp';
    }

    return null;
  }

  public getCurrentSfp(): PortSfp | null {
    const sfpData: unknown = showData(this.dto)?.sfp;

    if (!_.isPlainObject(sfpData)) {
      return null;
    }

    const sfp = sfpData as RawSfpData;

    return {
      combo: sfp.combo === true,
      module: readSfpModule(sfp),
    };
  }

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    super(dto, ctx, collection);
    this.plugProcessor(EthernetProcessor);
  }

  private getStatusLabel(): string {
    return showData(this.dto)?.label ?? '';
  }

  public isSfpPort(): boolean {
    return _.has(this.dto.show, 'sfp');
  }

  public isComboPort(): boolean {
    return Boolean(showData(this.dto)?.sfp?.combo);
  }

  public isSfpTransceiverActive(): boolean {
    return showData(this.dto)?.sfp?.transceiver === 'external';
  }

  public isWanPort(): boolean {
    return this.roles.getRoles().includes(NETWORK_ROLE.INET);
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
  return entity.type === DEVICE_INTERFACE_TYPE.Port;
};
