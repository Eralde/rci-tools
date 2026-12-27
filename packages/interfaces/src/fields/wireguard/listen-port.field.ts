import type {EntityCore} from '../../entity-core';
import {NumberField} from '../basic/number.field';
import type {FieldOptions} from '../_base.field';

export class ListenPortField extends NumberField {
  constructor(entity: EntityCore, options: FieldOptions<number> = {}) {
    super(entity, 'wireguard.listen-port.port', options);
  }
}
