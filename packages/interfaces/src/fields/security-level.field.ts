import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {SECURITY_LEVEL, type SecurityLevel} from '../rci';
import {isRecord} from '../reads/reply.utils';
import {BaseField} from './_base.field';

const LEVELS: readonly string[] = Object.values(SECURITY_LEVEL);

/**
 * The saved security level of an interface: `{private: true}`, `{protected: true}` or `{public: true}`.
 * The device always has a level on an interface that can have one and refuses `no`, so there is no way to clear it.
 */
export class SecurityLevelField extends BaseField<SecurityLevel | null> {
  constructor(entity: EntityCore) {
    super(entity, 'security-level');
  }

  public getDefaultValue(): SecurityLevel | null {
    return null;
  }

  /** `null` when no level is saved, as on a draft, or when the saved value is not exactly one level. */
  public override readConfig(): SecurityLevel | null {
    const saved: unknown = _.get(this.entity.dto, this.readPath);

    if (!isRecord(saved)) {
      return null;
    }

    const levels = Object.values(SECURITY_LEVEL).filter((level) => saved[level] === true);

    return levels.length === 1 ? levels[0] ?? this.getDefaultValue() : this.getDefaultValue();
  }

  public override writeConfig(level: SecurityLevel): RciQuery[] {
    if (!LEVELS.includes(level)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: the security level is not private, protected or public; no queries returned`,
      );

      return [];
    }

    return super.writeConfig(level);
  }

  protected override getValueChangingQuery(level: SecurityLevel | null): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, this.writePath, {[String(level)]: true});
  }
}
