import {type EntityDto, InterfaceEntity} from './core';
import {Creatable, Ipv4, PortRoles, Roles} from './capabilities';
import {StringField} from './fields';

export class VlanEntity extends InterfaceEntity {
  public static readonly NDM_TYPE = 'Vlan';

  // initializers run after super() — `dto`, `name` are already set
  public readonly mtu = new StringField(this, 'ip.mtu');
  public readonly ip = this.use(new Ipv4(this));
  public readonly roles = this.use(new Roles(this));
  public readonly lifecycle = this.use(new Creatable(this));

  constructor(dto: EntityDto) {
    super(dto);
    this.processors.push('EthernetProcessor');
  }
}

export class PortEntity extends InterfaceEntity {
  public static readonly NDM_TYPE = 'Port';

  private readonly label = String(this.dto.show?.['label'] ?? '');
  public readonly roles = this.use(new PortRoles(this, this.label));
}

// everything else: base only (no MTU — `other.mtu` must not compile)
export class OtherEntity extends InterfaceEntity {}

export const buildCollection = (dtos: EntityDto[]): InterfaceEntity[] => {
  const collection = dtos.map((dto) => {
    switch (dto.show?.['type']) {
      case VlanEntity.NDM_TYPE:
        return new VlanEntity(dto);
      case PortEntity.NDM_TYPE:
        return new PortEntity(dto);
      default:
        return new OtherEntity(dto);
    }
  });

  collection.forEach((e) => e.attach(collection));

  return collection;
};
