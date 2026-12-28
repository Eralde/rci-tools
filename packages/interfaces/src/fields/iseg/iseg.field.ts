import type {SegmentEntity} from '../../entity/segment/segment.entity';
import type {IsegModel} from './iseg.types';
import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {type PortEntity, isPortEntity} from '../../entity/port.entity';
import {INTERLAYER_NAME} from '../../entity-model.types';
import {CompositeField} from '../_composite.field';
import {toNumber} from '../../reads/reply.utils';
import {
  type InterfaceIncludeType,
  type InterfaceIsegConfiguration,
  type InterfaceIsegReadConfiguration,
  StringHelper,
} from '../../rci';

export class IsegField extends CompositeField<IsegModel, SegmentEntity> {
  protected override readonly requiredMembers = ['vlan', 'accessPorts', 'trunkPorts', 'include'] as const;

  private readonly configuration: InterfaceIsegReadConfiguration;

  constructor(
    entity: SegmentEntity,
  ) {
    super(entity, '');

    this.configuration = (this.entity.dto.sc[INTERLAYER_NAME.ISEG] ?? {}) as InterfaceIsegReadConfiguration;
  }

  public static getIsegConfiguration(iseg: IsegModel): InterfaceIsegConfiguration {
    const ports = [...iseg.accessPorts, ...iseg.trunkPorts].join(',');
    const vlanPorts = iseg.trunkPorts.join(',');
    const includeList = iseg.include.join(',');

    return {
      'vlan': iseg.vlan,
      'port': ports,
      'vlan-port': vlanPorts,
      'include': includeList,
    };
  }

  public getDefaultValue(): IsegModel {
    return {
      vlan: '',
      accessPorts: [],
      trunkPorts: [],
      include: [],
    };
  }

  public override readConfig(): IsegModel {
    const port = StringHelper.stringToPortsArray(this.configuration.port);
    const trunkPorts = StringHelper.stringToPortsArray(this.configuration['vlan-port']);

    const accessPorts = _.difference(port, trunkPorts);
    const include = (this.configuration.include ?? '').split(',')
      .filter(Boolean);

    return {
      vlan: this.configuration.vlan ?? '',
      accessPorts,
      trunkPorts,
      include,
    };
  }

  public getBusyVlanList(): number[] {
    return String(this.configuration['busy-vlan'] ?? '')
      .split(',')
      .filter(Boolean)
      .map(Number);
  }

  public getAccessPorts(): PortEntity[] {
    const accessPortLabelList = this.readConfig().accessPorts;

    return this.entity.deviceEntities
      .filter(isPortEntity)
      .filter((item) => accessPortLabelList.includes(item.label));
  }

  protected override getValueChangingQuery(iseg: IsegModel): RciQuery[] {
    const isegData = IsegField.getIsegConfiguration(iseg);

    return makeConfigurationQueries(this.entity.name, INTERLAYER_NAME.ISEG, isegData);
  }

  public getBoundVlanId(): number | null {
    // Each segment created with `interface iseg` will have a `Vlan` interface bound to it.
    // But the `include` field in the `iseg` configuration will not contain this `Vlan` interface.
    // To get its index (VLAN id), we need to read the configuration of the segment entity itself.
    // The Vlan interface will be either in the list of interfaces included in the segment
    // or in the `inherit` configuration block.
    const configuration = this.entity.dto.sc;

    if (_.has(configuration, 'inherit')) {
      const inherit = configuration.inherit as {interface?: unknown} | null | undefined;

      return this.readBoundVlanId(inherit?.interface);
    }

    const includeItems = (configuration['include'] ?? []) as InterfaceIncludeType[];
    const includeList: string[] = includeItems
      .map((item) => {
        return String((item as {interface?: string | null} | null | undefined)?.interface ?? '');
      })
      .filter(Boolean);

    for (const includedInterface of includeList) {
      const vlanId = this.readBoundVlanId(includedInterface);

      if (vlanId !== null) {
        return vlanId;
      }
    }

    return null;
  }

  private readBoundVlanId(name: unknown): number | null {
    if (typeof name !== 'string') {
      return null;
    }

    const suffix = /\/Vlan(\d+)$/.exec(name)?.[1];

    return suffix === undefined ? null : toNumber(suffix);
  }
}
