import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../entity-core';
import {BaseField} from './_base.field';

export abstract class CompositeField<T extends object, E extends EntityCore = EntityCore> extends BaseField<T, E> {
  /** Members that `writeConfig()` needs. `readConfig()` must always return them. */
  protected abstract readonly requiredMembers: ReadonlyArray<keyof T & string>;

  public override writeConfig(model: T): RciQuery[] {
    const missing = this.requiredMembers.filter((key) => _.isNil(model?.[key]));

    if (missing.length > 0) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs ${missing.join(', ')}; no queries returned`,
      );

      return [];
    }

    return super.writeConfig(this.pickKnownMembers(model) as T);
  }

  public patchConfig(changes: Partial<T>): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    const saved = this.configValue;
    const merged = {...saved, ...this.pickKnownMembers(changes)};

    if (this.areValuesEqual(saved, merged)) {
      return [];
    }

    return this.getPatchQuery(saved, merged);
  }

  protected getPatchQuery(_saved: T, merged: T): RciQuery[] {
    return this.getValueChangingQuery(merged);
  }

  /**
   * Members that may be in a query; others are dropped with a warning. `getDefaultValue()` must list the optional members too,
   * or override this method. `null` means a raw device object, whose keys are not known in advance.
   */
  protected getMemberKeys(): readonly string[] | null {
    return Object.keys(this.getDefaultValue());
  }

  private pickKnownMembers(model: Partial<T>): Partial<T> {
    const keys = this.getMemberKeys();
    const given = _.omitBy(model ?? {}, _.isNil) as Partial<T>;

    if (keys === null) {
      return given;
    }

    const unknown = Object.keys(given).filter((key) => !keys.includes(key));

    if (unknown.length > 0) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: unknown members are left out: ${unknown.join(', ')}`,
      );
    }

    return _.pick(given, keys) as Partial<T>;
  }
}
