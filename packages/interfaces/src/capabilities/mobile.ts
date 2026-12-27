import type {RciQuery} from '@rci-tools/core';
import {makeConfigurationQueries} from '../helpers/query.helper';
import {ApnField, EnumField} from '../fields';
import {StringHelper, type CellularStandard, type SimCardState} from '../rci';
import {Capability} from '../capability';
import type {InterfaceEntity} from '../entity/interface.entity';
import {showData as getShowData, type EntityShowData} from '../entity-model.types';
import {toNumber} from '../reads/reply.utils';

export enum CELLULAR_MODE {
  AUTO = 'auto',
  GSM = 'gsm',
  UMTS = 'umts',
  LTE = 'lte',
  NR5G = 'nr5g',
}

export class Mobile extends Capability<'mobile'> {
  public static readonly key = 'mobile';
  protected readonly entity: InterfaceEntity;
  public readonly apn: ApnField;
  public readonly cellularMode: EnumField<CELLULAR_MODE>;

  constructor(entity: InterfaceEntity) {
    super();

    this.entity = entity;
    this.apn = new ApnField(entity);
    this.cellularMode = new EnumField<CELLULAR_MODE>(entity, CELLULAR_MODE.AUTO, 'mobile.acq');
  }

  public isPlugged(): boolean {
    return this.showData?.plugged !== 'no';
  }
  public getCurrentImei(): string | null {
    return StringHelper.readCurrentText(this.showData?.imei);
  }
  public getCurrentModemName(): string | null {
    return StringHelper.readCurrentText(this.showData?.product);
  }
  public getCurrentStandard(): CellularStandard | null {
    return StringHelper.readCurrentText(this.showData?.mobile) as CellularStandard | null;
  }
  public getCurrentApn(): string | null {
    return StringHelper.readCurrentText(this.showData?.apn);
  }
  public getCurrentOperatorName(): string | null {
    return StringHelper.readCurrentText(this.showData?.operator);
  }
  public getCurrentSignalLevel(): number | null {
    return toNumber(this.showData?.['signal-level']);
  }

  protected get showData(): EntityShowData | null | undefined {
    return getShowData(this.entity.dto);
  }

  public makeUsbPowerCycleQueries(pause: number): RciQuery[] {
    if (!Number.isFinite(pause) || pause <= 0) {
      this.entity.ctx.logger.warning(`${this.entity.name}: Mobile.makeUsbPowerCycleQueries requires a positive pause`);

      return [];
    }

    return makeConfigurationQueries(this.entity.name, 'usb.power-cycle', {pause});
  }
}

export class SimMobile extends Mobile {
  public getCurrentSimState(): SimCardState | null {
    return StringHelper.readCurrentText(this.showData?.sim) as SimCardState | null;
  }
  public getCurrentPinAttempts(): number | null {
    return toNumber(this.showData?.['pin-attempts']);
  }
  public makeSetPinCodeQueries(pin: string): RciQuery[] {
    if (typeof pin !== 'string' || pin.trim().length === 0) {
      this.entity.ctx.logger.warning(`${this.entity.name}: SimMobile.makeSetPinCodeQueries requires the PIN as non-empty text`);

      return [];
    }

    return makeConfigurationQueries(this.entity.name, 'sim', {pin});
  }
}

export class ExtendedMobile extends SimMobile {
  public isInternalModem(): boolean {
    return Boolean(this.showData?.embedded);
  }
  public override isPlugged(): boolean {
    return this.isInternalModem() || super.isPlugged();
  }
  public getCurrentPhone(): string | null {
    return StringHelper.readCurrentText(this.showData?.phone);
  }
}
