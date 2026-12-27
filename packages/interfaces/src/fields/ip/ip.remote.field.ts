import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import type {EntityCore} from '../../entity-core';
import {BaseField} from '../_base.field';
import {IP_REMOTE} from './ip.constants';
import {IP_MASK_SINGLE, NO_COMMAND} from '../../rci';

/** Reading the remote address does not expose its saved mask; writes use a single-host mask. */
export class IpRemoteField extends BaseField<string> {
  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, IP_REMOTE);
  }

  public getDefaultValue(): string {
    return '';
  }

  public override readConfig(): string {
    const ipConfiguration = this.entity.dto.sc['ip'] as {
      remote?: {address?: string | null} | null;
    } | null | undefined;

    return ipConfiguration?.remote?.address ?? '';
  }

  protected override getValueChangingQuery(remote: string): RciQuery[] {
    const ipRemoteData = remote
      ? [NO_COMMAND, {address: remote, mask: IP_MASK_SINGLE}]
      : NO_COMMAND;

    const remoteQueries = [_.set({}, IP_REMOTE, ipRemoteData)];

    return makeConfigurationQueries(
      this.entity.name,
      [
        ...remoteQueries,
      ],
    );
  }
}
