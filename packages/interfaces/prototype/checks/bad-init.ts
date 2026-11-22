// Negative check: parameter property + initializer that reads it (expect TS2729)
class Field { constructor(private readonly owner: Base) { void owner.dto.length; } }
export class Base {
  private readonly description = new Field(this);
  private readonly early = this.dto.length;
  constructor(public readonly dto: string) {}
}
