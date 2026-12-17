import * as _ from 'lodash-es';
import {type ModelContext, type ModelLogger, type RuntimeInput, createModelContext} from './context';
import {InterfaceCollection} from './collection';
import {corePlugin} from './core-plugin';
import type {EntityResolver, ModelPlugin} from './plugin.types';
import {
  type EntityDto,
  type InterfaceEntityType,
  type NdmRciIpoeListItem,
  type NdmRciIpvcListItem,
} from './entity-model.types';
import type {NdmTrait} from './ndm-trait';
import type {GenericObject} from './rci';

const NO_OP_LOGGER: ModelLogger = {
  info: () => undefined,
  warning: () => undefined,
  error: () => undefined,
};

export interface EntityModelOptions {
  plugins?: ModelPlugin[];
  runtime: () => RuntimeInput;
  logger?: ModelLogger; // no-op by default
}

// Device responses (the keys correspond to the requested RCI commands)
export interface DeviceResponses {
  sc: GenericObject; // `show sc interface`
  show: GenericObject; // `show interface`
  ipoe?: GenericObject; // `show sc interface ipoe`
  ipvc?: GenericObject; // `show sc interface ipvc`
}

export interface EntityModel {
  readonly context: ModelContext;

  toDtoList(responses: DeviceResponses): EntityDto[];

  /** Builds a collection of entities sharing their model context and interlayer data. */
  fromResponses(responses: DeviceResponses, options?: {trait?: NdmTrait}): InterfaceCollection;
}

const sortResolvers = (resolvers: EntityResolver[]): EntityResolver[] => {
  // `sortBy` is stable: the resolvers with equal priority keep their registration order
  return _.sortBy(resolvers, (resolver) => -resolver.priority);
};

const collectResolvers = (plugins: ModelPlugin[]): EntityResolver[] => {
  const resolvers: EntityResolver[] = [];

  [corePlugin, ...plugins].forEach((plugin) => {
    (plugin.entities ?? []).forEach((resolver) => {
      const index = resolvers.findIndex((item) => item.id === resolver.id);

      // The same `id` replaces the previous resolver
      if (index >= 0) {
        resolvers.splice(index, 1);
      }

      resolvers.push(resolver);
    });
  });

  return sortResolvers(resolvers);
};

export const createEntityModel = (options: EntityModelOptions): EntityModel => {
  const context = createModelContext(options.runtime, options.logger ?? NO_OP_LOGGER);
  const resolvers = collectResolvers(options.plugins ?? []);

  const toInterlayerLists = (responses: DeviceResponses): {
    ipoe: NdmRciIpoeListItem[];
    ipvc: NdmRciIpvcListItem[];
  } => ({
    ipoe: _.map(
      responses.ipoe ?? {},
      (ipoe, id): NdmRciIpoeListItem => ({...ipoe, id}) as NdmRciIpoeListItem,
    ),
    ipvc: _.map(
      responses.ipvc ?? {},
      (ipvc, id): NdmRciIpvcListItem => ({...ipvc, id}) as NdmRciIpvcListItem,
    ),
  });

  const toDtoList = (responses: DeviceResponses): EntityDto[] => {
    return _.values(responses.show).map((showData: GenericObject): EntityDto => {
      // It is possible that data from the `show interface` command,
      // which is not present in the data from the `show sc interface` command
      const sc = _.get(responses.sc, showData['id'], {}); // interface configuration (cached)

      return {sc, show: showData};
    });
  };

  const resolveEntity = (dto: EntityDto, collection: InterfaceCollection): InterfaceEntityType => {
    const resolver = resolvers.find((item) => item.match(dto, context, collection));

    if (!resolver) {
      throw new Error(`model: no resolver found for "${_.get(dto, 'show.id')}"`);
    }

    return new resolver.ctor(dto, context, collection);
  };

  const fromResponses: EntityModel['fromResponses'] = (responses, {trait} = {}) => {
    const interlayers = toInterlayerLists(responses);
    const dtos = toDtoList(responses);

    return new InterfaceCollection({ctx: context, ...interlayers}, (collection) => {
      const entities = dtos.map((dto) => resolveEntity(dto, collection));
      const selectedEntities = trait ? entities.filter((entity) => entity.hasNdmTrait(trait)) : entities;

      selectedEntities.forEach((entity) => entity.attach(collection));

      return selectedEntities;
    });
  };

  return {context, toDtoList, fromResponses};
};
