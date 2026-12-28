import {Capability, type InterfaceEntity} from '@rci-tools/interfaces';

export class Mws extends Capability<'mws'> {
  public static readonly key = 'mws';
  protected readonly entity: InterfaceEntity;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
  }

  public getCurrentInterfaceName(): string | null {
    const mws = this.entity.dto.show['mws'] as {interface?: unknown} | undefined;

    return typeof mws?.interface === 'string' && mws.interface.length > 0 ? mws.interface : null;
  }
}
