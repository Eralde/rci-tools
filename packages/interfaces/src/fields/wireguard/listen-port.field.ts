import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {isWireguardPort} from '../../helpers/wireguard.helper';
import {NumberField} from '../basic/number.field';
import type {FieldOptions} from '../_base.field';

export class ListenPortField extends NumberField {
  constructor(entity: EntityCore, options: FieldOptions<number> = {}) {
    super(entity, 'wireguard.listen-port.port', options);
  }

  protected override makeQueries(port: number): RciQuery[] {
    if (!isWireguardPort(port)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: the listen port is not an integer from 1 to 65535; no queries returned`,
      );

      return [];
    }

    return super.makeQueries(port);
  }
}
