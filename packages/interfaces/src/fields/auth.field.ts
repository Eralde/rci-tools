import * as _ from 'lodash-es';
import type {RciQuery} from '@rci-tools/core';
import {CompositeField} from './_composite.field';
import type {EntityCore} from '../entity-core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {type GenericObject, NO_COMMAND, type Values} from '../rci';

export const AUTH_TYPE = {
  PAP: 'pap',
  CHAP: 'chap',
  MSCHAP: 'mschap',
  MSCHAP_V2: 'mschap-v2',
} as const;

export type AuthType = Values<typeof AUTH_TYPE>;

export interface AuthModel {
  types: AuthType[];
  identity: string;
  password: string;
}

const IDENTITY = 'identity';
const PASSWORD = 'password';

const DEVICE_AUTH_TYPE_KEYWORDS = Object.values(AUTH_TYPE);

export class AuthField extends CompositeField<AuthModel> {
  protected override readonly requiredMembers = ['types', 'identity', 'password'] as const;

  constructor(
    protected override entity: EntityCore,
  ) {
    super(entity, 'authentication');
  }

  public getDefaultValue(): AuthModel {
    return {
      types: [],
      identity: '',
      password: '',
    };
  }

  public override readConfig(): AuthModel {
    const configuration = this.entity.dto.sc;
    const authData = _.get(configuration, this.writePath, null) as
      (GenericObject & {identity?: string; password?: string}) | null | undefined;

    if (!authData) {
      return this.getDefaultValue();
    }

    return {
      types: DEVICE_AUTH_TYPE_KEYWORDS.filter((keyword) => Boolean(authData[keyword])),
      identity: authData[IDENTITY] ?? '',
      password: authData[PASSWORD] ?? '',
    };
  }

  protected override getValueChangingQuery(model: AuthModel): RciQuery[] {
    if (!model.identity || !model.password) {
      this.entity.ctx.logger.info(
        `"${this.writePath}" block with empty ${IDENTITY} or ${PASSWORD} is meaningless; cleanup`,
      );

      return makeConfigurationQueries(this.entity.name, this.writePath, this.getClearQueryData());
    }

    const data = DEVICE_AUTH_TYPE_KEYWORDS
      .reduce<GenericObject>(
        (acc, keyword) => {
          acc[keyword] = model.types.includes(keyword);

          return acc;
        },
        {
          [IDENTITY]: model.identity,
          [PASSWORD]: model.password,
        },
      );

    return makeConfigurationQueries(this.entity.name, this.writePath, data);
  }

  protected override getPatchQuery(saved: AuthModel, merged: AuthModel): RciQuery[] {
    const isComplete = ({identity, password}: AuthModel): boolean => Boolean(identity && password);

    if (!isComplete(saved) && !isComplete(merged)) {
      this.entity.ctx.logger.warning(
        `${this.entity.name}: auth.patchConfig() needs both identity and password; no queries returned`,
      );

      return [];
    }

    return super.getPatchQuery(saved, merged);
  }

  protected override areValuesEqual(value1: AuthModel, value2: AuthModel): boolean {
    return _.isEqual({...value1, types: [...value1.types].sort()}, {...value2, types: [...value2.types].sort()});
  }

  protected getClearQueryData(): GenericObject {
    const clearAuthTypes = DEVICE_AUTH_TYPE_KEYWORDS
      .reduce<GenericObject>(
        (acc, keyword) => {
          acc[keyword] = NO_COMMAND;

          return acc;
        },
        {},
      );

    return {
      ...clearAuthTypes,
      [IDENTITY]: NO_COMMAND,
      [PASSWORD]: NO_COMMAND,
      ...NO_COMMAND,
    };
  }
}
