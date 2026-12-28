import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import type {EntityCore} from '../../entity-core';
import {BaseField} from '../_base.field';
import {makeConfigurationQueries} from '../../helpers/query.helper';
import {NO_COMMAND, readWpa3, WifiEncryptionHelper} from '../../rci';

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

interface SavedWepKey {
  id: number;
  [key: string]: unknown;
}

interface WepKeyRemoval {
  id: number;
  no: true;
}

const isSavedWepKey = (item: unknown): item is SavedWepKey => {
  return _.isPlainObject(item) && typeof (item as Record<string, unknown>)['id'] === 'number';
};

const readSavedWepKeys = (value: unknown): SavedWepKey[] => {
  return Array.isArray(value) ? value.filter(isSavedWepKey) : [];
};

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

  public override writeConfig(model: WifiEncryptionConfiguration & {enable: boolean}): RciQuery[] {
    if (!_.isPlainObject(model)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs an object; no queries returned`,
      );

      return [];
    }

    if (this.areValuesEqual(this.configValue, model)) {
      return [];
    }

    if (_.isNil(model.enable)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs enable; no queries returned`,
      );

      return [];
    }

    if (!_.isNil(model.key) && !(Array.isArray(model.key) && model.key.every((item) => {
      return _.isPlainObject(item) && typeof item.id === 'number';
    }))) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: writeConfig() needs key as a list of {id, hex}; no queries returned`,
      );

      return [];
    }

    if (model.enable === true && !this.hasEnabledMethod(model)) {
      this.warnEnabledWithoutMethod();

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
        `${this.entity.name}, ${this.constructor.name}: patchConfig() needs an object; no queries returned`,
      );

      return [];
    }

    const patch = _.omitBy(changes, _.isNil) as Partial<WifiEncryptionConfiguration>;
    const unknown = Object.keys(patch).filter((key) => !WRITABLE_MEMBERS.includes(key as WritableMember));

    if (unknown.length > 0) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}, ${this.constructor.name}: unknown members are left out: ${unknown.join(', ')}`,
      );
    }

    const saved = this.readConfig();
    const merged = {...saved, ..._.pick(patch, WRITABLE_MEMBERS)};

    if (this.areValuesEqual(saved, merged)) {
      return [];
    }

    if (merged.enable === true && !this.hasEnabledMethod(merged)) {
      this.warnEnabledWithoutMethod();

      return [];
    }

    return this.getChangedMemberQueries(saved, merged);
  }

  protected override getValueChangingQuery(model: WifiEncryptionConfiguration): RciQuery[] {
    return this.getChangedMemberQueries(this.readConfig(), model, true);
  }

  private warnEnabledWithoutMethod(): void {
    this.entity.ctx.logger.warning(
      `${this.entity.name}, ${this.constructor.name}: an encryption method is needed when enable is true; no queries returned`,
    );
  }

  private hasEnabledMethod(model: WifiEncryptionConfiguration): boolean {
    return model.wpa === true
      || model.wpa2 === true
      || model.owe === true
      || readWpa3(model.wpa3).enabled
      || WifiEncryptionHelper.hasWepKey(model.key);
  }

  private getChangedMemberQueries(
    saved: WifiEncryptionConfiguration,
    model: WifiEncryptionConfiguration,
    replace: boolean = false,
  ): RciQuery[] {
    const changes: Partial<Record<WritableMember, unknown>> = {};

    for (const member of WRITABLE_MEMBERS) {
      if (member === 'key' && replace) {
        const keyChanges = this.getKeyReplacementItems(saved.key, model.key);

        if (keyChanges.length > 0) {
          changes.key = keyChanges;
        }

        continue;
      }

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

  // The device refuses key: {no: true}; each key is removed by its id.
  private getKeyReplacementItems(
    saved: unknown,
    target: WifiEncryptionConfiguration['key'],
  ): Array<NonNullable<WifiEncryptionConfiguration['key']>[number] | WepKeyRemoval> {
    const savedKeys = readSavedWepKeys(saved);
    const targetKeys = target ?? [];
    const removed = savedKeys
      .filter((savedKey) => !targetKeys.some((targetKey) => targetKey.id === savedKey.id))
      .map(({id}) => ({id, no: true as const}));
    const changed = targetKeys.filter((targetKey) => {
      const savedKey = savedKeys.find((item) => item.id === targetKey.id);

      return savedKey === undefined || !_.isEqual(savedKey, targetKey);
    });

    return [...removed, ...changed];
  }
}
