import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries, makeInterlayerCreationQueries} from '../helpers/query.helper';
import {NO_COMMAND} from '../rci';
import {IpoeField, IpvcField, type IpvcModel, type MinimalIpoeModel} from '../fields';
import {IsegField} from '../fields/iseg/iseg.field';
import type {IsegModel} from '../fields/iseg/iseg.types';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';

export interface InterlayerCreation<C> {
  makeQueries(config: C): RciQuery[];
}

export const interlayerCreation = <C>(
  interlayer: string,
  toConfiguration: (config: C) => object,
): InterlayerCreation<C> => ({
  makeQueries: (config) => makeInterlayerCreationQueries(interlayer, toConfiguration(config)),
});

export class Deletable extends Capability<'lifecycle'> {
  public static readonly key = 'lifecycle';
  protected readonly entity: InterfaceEntity;

  constructor(entity: InterfaceEntity) {
    super();
    this.entity = entity;
  }

  public makeDeletionQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, NO_COMMAND);
  }
}

export class Creatable extends Deletable {
  public makeCreationQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, {});
  }
}

export class InterlayerDeletable extends Deletable {
  protected readonly interlayer: string;

  constructor(entity: InterfaceEntity, interlayer: string) {
    super(entity);
    this.interlayer = interlayer;
  }

  public override makeDeletionQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, this.interlayer, NO_COMMAND);
  }
}

export class IpvcDeletable extends Deletable {
  public override makeDeletionQueries(): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'ipvc.no', true);
  }
}

export const ipoeCreation = interlayerCreation<MinimalIpoeModel>(
  'ipoe',
  (config) => IpoeField.getFullNdmIpoeConfiguration(config),
);
export const segmentCreation = interlayerCreation<IsegModel>(
  'iseg',
  (config) => IsegField.getNdmIsegConfiguration(config),
);
export const ipvcCreation = interlayerCreation<{config: IpvcModel; parent: InterfaceEntity}>(
  'ipvc',
  ({config, parent}) => ({
    ...IpvcField.toNdmIpvcConfiguration(config),
    parent: parent.name,
  }),
);
