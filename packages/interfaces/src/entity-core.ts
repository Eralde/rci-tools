import type {ModelContext} from './context';
import type {InterfaceCollection} from './collection';
import type {DeviceInterfaceType, EntityDto, InterfaceEntityType} from './entity-model.types';
import type {InterfaceTrait} from './interface-trait';

export interface EntityCore {
  readonly dto: EntityDto;
  readonly name: string;
  readonly type: DeviceInterfaceType | (string & {});
  readonly ctx: ModelContext;
  readonly collection: InterfaceCollection | null;
  readonly isDraft: boolean;
  readonly deviceEntities: readonly InterfaceEntityType[];
  hasTrait(trait: InterfaceTrait): boolean;
}
