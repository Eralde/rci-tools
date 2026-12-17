import type {CreateEntityOptions} from '../../collection';
import type {CreatableEntityType} from '../../entity-model.types';
import type {Constructable} from '../../rci';
import type {ClassProbe, ProbeContext} from '../harness';

type CreationOptions = (ctx: ProbeContext) => CreateEntityOptions | undefined;

export function lifecycleCreationProbe(
  ctor: Constructable<CreatableEntityType>,
  getOptions?: CreationOptions,
): ClassProbe {
  return (ctx) => {
    const draft = ctx.collection.create(ctor, getOptions?.(ctx));

    return {name: draft.name, queries: draft.lifecycle.makeCreationQueries()};
  };
}
