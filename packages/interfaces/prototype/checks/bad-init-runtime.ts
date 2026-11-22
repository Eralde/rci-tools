class Field { constructor(private readonly owner: Base) { console.log('  field sees owner.dto =', owner.dto); } }
export class Base {
  private readonly description = new Field(this);
  constructor(public readonly dto: string) {}
}
new Base('dto-value');
