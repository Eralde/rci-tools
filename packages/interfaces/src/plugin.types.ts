import type {Constructable} from './rci';
import type {ModelContext} from './context';
import type {InterfaceCollection} from './collection';
import type {EntityDto, InterfaceEntityType} from './entity-model.types';
import type {EntityClassReplacement} from './entity-replacement';

export interface EntityResolver {
  id: string; // a plugin resolver with the same `id` as an earlier plugin's replaces it; core ids are reserved
  priority: number; // plugins use 1–99; core uses 100 and above, fallback 0; checked in descending order
  match(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection): boolean;
  ctor: Constructable<InterfaceEntityType>;
}

export interface ModelPlugin {
  name: string;
  entities?: EntityResolver[];
  replace?: EntityClassReplacement[];
}
