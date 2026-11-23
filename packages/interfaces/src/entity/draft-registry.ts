import type {InterfaceEntity} from './interface.entity';

const draftEntities = new WeakSet<InterfaceEntity>();

export function markAsDraft(entity: InterfaceEntity): void {
  draftEntities.add(entity);
}

export function isMarkedAsDraft(entity: InterfaceEntity): boolean {
  return draftEntities.has(entity);
}
