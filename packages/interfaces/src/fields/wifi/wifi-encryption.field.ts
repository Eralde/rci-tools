import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {BaseField} from '../_base.field';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {NO_COMMAND, readWpa3} from '../../rci';

export interface WifiEncryptionConfiguration {
  enable?: boolean | null;
  wpa?: boolean | null;
  wpa2?: boolean | null;
  wpa3?: boolean | {'enabled'?: boolean; 'enable'?: boolean; 'suite-b'?: boolean} | null;
  owe?: boolean | null;
  key?: Array<{hex: string; id: number; default?: boolean; no?: boolean}> | null;
  [key: string]: unknown;
}

const WRITABLE_MEMBERS = ['enable', 'wpa', 'wpa2', 'wpa3', 'owe', 'key'] as const;

type WritableMember = typeof WRITABLE_MEMBERS[number];

const areMembersEqual = (member: WritableMember, left: unknown, right: unknown): boolean => {
  if (member === 'wpa3') {
    return _.isEqual(readWpa3(left), readWpa3(right));
  }

  if (member === 'key') {
    // RCI key-entry ordering and empty-entry cleanup are device-specific.
    return _.isEqual(left ?? [], right ?? []);
  }

  return Boolean(left) === Boolean(right);
};

const toWriteValue = (member: WritableMember, value: unknown): unknown => {
  if (member === 'wpa3') {
    const state = readWpa3(value);

    return state.suiteB
      ? {'enable': state.enabled, 'suite-b': true}
      : {no: !state.enabled};
  }

  if (member === 'key') {
    return value;
  }

  return {no: value !== true};
};

export class WifiEncryptionField extends BaseField<WifiEncryptionConfiguration> {
  constructor(entity: EntityCore) {
    super(entity, 'encryption');
  }

  public override readConfig(): WifiEncryptionConfiguration {
    const config = super.readConfig();

    return _.isPlainObject(config) ? config : {};
  }

  public getDefaultValue(): WifiEncryptionConfiguration {
    return {};
  }

  public override writeConfig(model: WifiEncryptionConfiguration): RciQuery[] {
    if (!_.isPlainObject(model)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs an object; nothing is sent`,
      );

      return [];
    }

    return super.writeConfig(model);
  }

  public patchConfig(changes: Partial<WifiEncryptionConfiguration>): RciQuery[] {
    if (!this.isAvailable()) {
      return [];
    }

    if (!_.isPlainObject(changes)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: patchConfig() needs an object; nothing is sent`,
      );

      return [];
    }

    const patch = _.omitBy(changes, _.isNil) as Partial<WifiEncryptionConfiguration>;
    const unknown = Object.keys(patch).filter((key) => !WRITABLE_MEMBERS.includes(key as WritableMember));

    if (unknown.length > 0) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: unknown members are not sent: ${unknown.join(', ')}`,
      );
    }

    const saved = this.readConfig();
    const merged = {...saved, ..._.pick(patch, WRITABLE_MEMBERS)};

    return this.getChangedMemberQueries(saved, merged);
  }

  protected override getValueChangingQuery(model: WifiEncryptionConfiguration): RciQuery[] {
    return this.getChangedMemberQueries(this.readConfig(), model, true);
  }

  private getChangedMemberQueries(
    saved: WifiEncryptionConfiguration,
    model: WifiEncryptionConfiguration,
    replace: boolean = false,
  ): RciQuery[] {
    const changes: Partial<Record<WritableMember, unknown>> = {};

    for (const member of WRITABLE_MEMBERS) {
      const savedHasMember = Object.hasOwn(saved, member);
      const modelHasMember = Object.hasOwn(model, member) && !_.isNil(model[member]);

      if (!modelHasMember) {
        if (replace && savedHasMember && !areMembersEqual(member, saved[member], undefined)) {
          changes[member] = NO_COMMAND;
        }

        continue;
      }

      if (!areMembersEqual(member, saved[member], model[member])) {
        changes[member] = toWriteValue(member, model[member]);
      }
    }

    if (Object.keys(changes).length === 0) {
      return [];
    }

    return makeConfigurationQueries(this.entity.name, {encryption: changes});
  }
}
