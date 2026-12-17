import type {ModelContext} from './context';
import type {InterfaceCollection} from './collection';
import type {EntityDto, InterfaceEntityType, NdmInterfaceType} from './entity-model.types';
import type {NdmTrait} from './ndm-trait';

export interface EntityCore {
  readonly dto: EntityDto;
  readonly name: string;
  readonly type: NdmInterfaceType;
  readonly ctx: ModelContext;
  readonly collection: InterfaceCollection | null;
  readonly isDraft: boolean;
  readonly deviceEntities: readonly InterfaceEntityType[];
  hasNdmTrait(trait: NdmTrait): boolean;
}
