import type {ModelContext} from './context';
import type {EntityDto, InterfaceEntityType, NdmInterfaceType} from './entity-model.types';
import type {NdmTrait} from './ndm-trait';

export interface EntityCore {
  readonly dto: EntityDto;
  readonly name: string;
  readonly type: NdmInterfaceType;
  readonly ctx: ModelContext;
  readonly collection: readonly InterfaceEntityType[];
  readonly isDraft: boolean;
  readonly deviceEntities: readonly InterfaceEntityType[];
  hasNdmTrait(trait: NdmTrait): boolean;
}
