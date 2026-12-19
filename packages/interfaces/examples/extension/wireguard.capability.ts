import {BaseField, Capability, type InterfaceEntity, component} from '@rci-tools/interfaces';

export class ListenPortField extends BaseField<number> {
  public getDefaultValue(): number {
    return 0;
  }
}

export class Wireguard extends Capability<'wireguard'> {
  public static readonly key = 'wireguard';
  public readonly listenPort: ListenPortField;

  constructor(entity: InterfaceEntity) {
    super();

    // `show sc interface` keeps the port as `{"listen-port": {"port": 41495}}`.
    this.listenPort = new ListenPortField(
      entity,
      'wireguard.listen-port.port',
      {requires: [component('wireguard')]},
    );
  }
}
