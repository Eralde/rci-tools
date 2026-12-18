import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {ApnField, EnumField} from '../fields';
import type {AuthField, AuthModel} from '../fields/auth.field';
import {CELLULAR_STANDARD, type CellularStandard, SIM_CARD_STATE, type SimCardState} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData as getShowData, type EntityShowData} from '../entity-model.types';

export enum CELLULAR_MODE {
  AUTO = 'auto',
  GSM = 'gsm',
  UMTS = 'umts',
  LTE = 'lte',
  NR5G = 'nr5g',
}

export interface MobileConnectionInfo {
  modemName: string;
  imei: string;
  currentStandard: CellularStandard;
  operatorName: string;
  apn: string;
  authData: AuthModel | null;
}

export class Mobile extends Capability<'mobile'> {
  public static readonly key = 'mobile';
  protected readonly entity: InterfaceEntity;
  protected readonly deps: {auth?: AuthField};
  public readonly apn: ApnField;
  public readonly cellularMode: EnumField<CELLULAR_MODE>;

  constructor(entity: InterfaceEntity, deps: {auth?: AuthField} = {}) {
    super();

    this.entity = entity;
    this.deps = deps;
    this.apn = new ApnField(entity);
    this.cellularMode = new EnumField<CELLULAR_MODE>(entity, CELLULAR_MODE.AUTO, 'mobile.acq');
  }

  public isPlugged(): boolean {
    return (this.showData?.plugged ?? 'yes') === 'yes';
  }
  public getCurrentImei(): string {
    return String(this.showData?.imei ?? '');
  }
  public getCurrentModemName(): string {
    return String(this.showData?.product ?? '');
  }
  public getCurrentStandard(): CellularStandard {
    return (this.showData?.mobile ?? CELLULAR_STANDARD.STANDARD_UNKNOWN) as CellularStandard;
  }
  public getCurrentApn(): string {
    return String(this.showData?.apn ?? '');
  }
  public getCurrentOperatorName(): string {
    return String(this.showData?.operator ?? '');
  }
  public getCurrentSignalLevel(): number {
    return Number(this.showData?.['signal-level'] ?? -1);
  }

  protected get showData(): EntityShowData | null | undefined {
    return getShowData(this.entity.dto);
  }

  public getConnectionInfo(): MobileConnectionInfo {
    return {
      modemName: this.getCurrentModemName(),
      imei: this.getCurrentImei(),
      currentStandard: this.getCurrentStandard(),
      operatorName: this.getCurrentOperatorName(),
      apn: this.apn.readConfig()?.apn || this.getCurrentApn(),
      authData: this.deps.auth?.readConfig() ?? null,
    };
  }

  public rebootUsbDevice(pause: number): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'usb.power-cycle', {pause});
  }
}

export class SimMobile extends Mobile {
  public getSimState(): SimCardState {
    return (this.showData?.sim ?? SIM_CARD_STATE.UNKNOWN) as SimCardState;
  }
  public getPinAttemptsCount(): number {
    return Number(this.showData?.['pin-attempts'] ?? 0);
  }
  public getSetPinCodeQueries(pin: string): RciQuery[] {
    return makeConfigurationQueries(this.entity.name, 'sim', {pin});
  }
}

export class ExtendedMobile extends SimMobile {
  constructor(entity: InterfaceEntity, deps: {auth?: AuthField} = {}) {
    super(entity, deps);
  }

  public isInternalModem(): boolean {
    return Boolean(this.showData?.embedded);
  }
  public override isPlugged(): boolean {
    return this.isInternalModem() || super.isPlugged();
  }
  public getCurrentPhone(): string {
    return String(this.showData?.phone ?? '');
  }
}
