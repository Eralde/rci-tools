import {StringField, VlanEntity} from '@rci-tools/interfaces';

export class AppVlanEntity extends VlanEntity {
  public readonly dhcpHostname: StringField = new StringField(this, 'ip.dhcp.client.hostname');
}
