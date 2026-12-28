import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import type {EntityCore} from '../entity-core';
import {BaseField} from './_base.field';

/**
 * For historical reasons there is an option to set the "via" field in the "connect" object,
 * and then disable the connection, so the final configuration will look like this:
 * ```json
 * {
 *   "interface": {
 *     "PPTP0": {
 *       "connect": {
 *         "via": "ISP",
 *         "no": true
 *       }
 *     }
 *   }
 * }
 *
 * ```
 *
 * Reading this field returns only the target interface; it does not show whether connect is disabled.
 * Frontend doesn't use the disabled-via combination, but that's why this field is separate from WrappedStringField.
 */
export class ViaField extends BaseField<string> {
  constructor(
    protected override entity: EntityCore,
    public override writePath: string = 'connect',
  ) {
    super(entity, writePath, {readPath: `sc.${writePath}.via`});
  }

  public getDefaultValue(): string {
    return '';
  }

  public override writeConfig(via: string): RciQuery[] {
    if (typeof via !== 'string') {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs text; no queries returned`,
      );

      return [];
    }

    return super.writeConfig(via);
  }

  protected override getValueChangingQuery(via: string): RciQuery[] {
    return makeConfigurationQueries(
      this.entity.name,
      this.writePath,
      {
        via: via || '',
      },
    );
  }
}
