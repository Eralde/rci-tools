import type {Constructable} from './rci';
import type {ModelContext} from './context';
import type {InterfaceCollection} from './collection';
import type {EntityDto, InterfaceEntityType} from './entity-model.types';
import type {EntityClassReplacement} from './entity-replacement';

export interface EntityResolver {
  id: string; // a plugin resolver with the same `id` as an earlier plugin's replaces it; core ids are reserved
  // Plugins use 1–99; current core rules 100+; future core types (0, 1); fallback 0.
  // Higher-priority resolvers are checked first.
  priority: number;
  match(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection): boolean;
  ctor: Constructable<InterfaceEntityType>;
}

export interface ModelPlugin {
  name: string;
  entities?: EntityResolver[];
  replace?: EntityClassReplacement[];
}
