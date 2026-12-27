import type {EntityCore} from '../../entity-core';
import {BaseField, type FieldOptions} from '../_base.field';

export class ListenPortField extends BaseField<number> {
  constructor(entity: EntityCore, options: FieldOptions<number> = {}) {
    super(entity, 'wireguard.listen-port.port', {defaultValue: 0, ...options});
  }

  public getDefaultValue(): number {
    return this.options?.defaultValue ?? 0;
  }
}
