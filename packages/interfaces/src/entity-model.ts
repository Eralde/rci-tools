import * as _ from 'lodash-es';
import {type DeviceProfile, type ModelContext, type ModelLogger, createModelContext} from './context';
import {InterfaceCollection} from './collection';
import {corePlugin} from './core-plugin';
import type {EntityResolver, ModelPlugin} from './plugin.types';
import {bindEntityClassResolver, isEntityClassReplacement, readEntityClassReplacement} from './entity-replacement';
import {
  type EntityDto,
  type InterfaceEntityType,
  type IpoeListItem,
  type IpvcListItem,
  showData as readEntityShowData,
} from './entity-model.types';
import type {InterfaceTrait} from './interface-trait';
import type {GenericObject} from './rci';

const NO_OP_LOGGER: ModelLogger = {
  info: () => undefined,
  warning: () => undefined,
  error: () => undefined,
};

export interface EntityModelOptions {
  plugins?: ModelPlugin[];
  runtime: () => DeviceProfile;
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
  fromResponses(responses: DeviceResponses, options?: {trait?: InterfaceTrait}): InterfaceCollection;
}

const sortResolvers = (resolvers: EntityResolver[]): EntityResolver[] => {
  // `sortBy` is stable: the resolvers with equal priority keep their registration order
  return _.sortBy(resolvers, (resolver) => -resolver.priority);
};

const CORE_RESOLVER_IDS = new Set((corePlugin.entities ?? []).map((resolver) => resolver.id));

const collectResolvers = (plugins: ModelPlugin[]): EntityResolver[] => {
  const resolvers = [...(corePlugin.entities ?? [])];

  plugins.forEach((plugin) => {
    (plugin.entities ?? []).forEach((resolver) => {
      if (!Number.isFinite(resolver.priority) || resolver.priority < 1 || resolver.priority > 99) {
        throw new Error(
          `model: resolver "${resolver.id}" of plugin "${plugin.name}" has priority ${resolver.priority}; plugin resolvers use 1–99`,
        );
      }

      if (CORE_RESOLVER_IDS.has(resolver.id)) {
        throw new Error(`model: resolver id "${resolver.id}" of plugin "${plugin.name}" is reserved`);
      }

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

interface ReplacementEntry {
  sub: EntityResolver['ctor'];
  plugin: ModelPlugin;
}

const collectReplacements = (plugins: ModelPlugin[]): Map<EntityResolver['ctor'], ReplacementEntry> => {
  const replacements = new Map<EntityResolver['ctor'], ReplacementEntry>();

  plugins.forEach((plugin) => {
    (plugin.replace ?? []).forEach((replacement) => {
      if (!isEntityClassReplacement(replacement)) {
        throw new Error(`model: plugin "${plugin.name}" has a replace item not made by replaceEntityClass()`);
      }

      const {base, sub} = readEntityClassReplacement(replacement);
      const existing = replacements.get(base);

      if (existing) {
        if (existing.plugin === plugin) {
          throw new Error(`model: plugin "${plugin.name}" replaces ${base.name} twice`);
        }

        throw new Error(`model: plugins "${existing.plugin.name}" and "${plugin.name}" both replace ${base.name}`);
      }

      replacements.set(base, {sub, plugin});
    });
  });

  return replacements;
};

const validateReplacements = (
  replacements: Map<EntityResolver['ctor'], ReplacementEntry>,
  resolvers: EntityResolver[],
): void => {
  replacements.forEach(({plugin}, base) => {
    const hasResolver = resolvers.some((resolver) => resolver.ctor === base);
    const hasPredecessor = [...replacements.values()].some((replacement) => replacement.sub === base);

    if (!hasResolver && !hasPredecessor) {
      throw new Error(
        `model: plugin "${plugin.name}" replaces ${base.name}, but no resolver or replacement builds it`,
      );
    }
  });
};

const createClassResolver = (
  replacements: Map<EntityResolver['ctor'], ReplacementEntry>,
): (EntityClass: EntityResolver['ctor']) => EntityResolver['ctor'] => {
  return (EntityClass) => {
    let resolvedClass = EntityClass;
    let replacement = replacements.get(resolvedClass);

    while (replacement) {
      resolvedClass = replacement.sub;
      replacement = replacements.get(resolvedClass);
    }

    return resolvedClass;
  };
};

export const createEntityModel = (options: EntityModelOptions): EntityModel => {
  const context = createModelContext(options.runtime, options.logger ?? NO_OP_LOGGER);
  const plugins = options.plugins ?? [];
  const resolvers = collectResolvers(plugins);
  const replacements = collectReplacements(plugins);

  validateReplacements(replacements, resolvers);

  const resolveClass = createClassResolver(replacements);

  const toInterlayerLists = (responses: DeviceResponses): {
    ipoe: IpoeListItem[];
    ipvc: IpvcListItem[];
  } => ({
    ipoe: _.map(
      responses.ipoe ?? {},
      (ipoe, id): IpoeListItem => ({...ipoe, id}) as IpoeListItem,
    ),
    ipvc: _.map(
      responses.ipvc ?? {},
      (ipvc, id): IpvcListItem => ({...ipvc, id}) as IpvcListItem,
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
      throw new Error(`model: no resolver found for "${readEntityShowData(dto)?.id}"`);
    }

    const EntityClass = resolveClass(resolver.ctor);

    return new EntityClass(dto, context, collection);
  };

  const fromResponses: EntityModel['fromResponses'] = (responses, {trait} = {}) => {
    const interlayers = toInterlayerLists(responses);
    const dtos = toDtoList(responses);

    const collection = new InterfaceCollection(
      {ctx: context, ...interlayers},
      (initializedCollection) => {
        const entities = dtos.map((dto) => resolveEntity(dto, initializedCollection));
        const selectedEntities = trait ? entities.filter((entity) => entity.hasTrait(trait)) : entities;

        selectedEntities.forEach((entity) => entity.attach(initializedCollection));

        return selectedEntities;
      },
    );

    bindEntityClassResolver(collection, resolveClass);

    return collection;
  };

  return {context, toDtoList, fromResponses};
};
