import * as _ from 'lodash-es';
import {BooleanField, StringField} from '../fields';
import type {ModelContext} from '../context';
import {deviceEntitiesFor, findDeviceEntity, type InterfaceCollection} from '../collection';
import {
  ConfLayerProcessor,
  ENTITY_STATUS,
  MobileProcessor,
  type EntityStatusInfo,
  type LayerProcessor,
  StatusProcessor,
} from '../entity-status';
import {
  type EntityDto,
  type EntityTypeInfo,
  type EntityTypePart,
  type InterfaceEntityType,
  type Ip46Entity,
  showData,
} from '../entity-model.types';
import type {InterfaceTrait} from '../interface-trait';
import {type Constructable, type InterfacePendingBlock, SECURITY_LEVEL} from '../rci';
import type {EntityCore} from '../entity-core';
import {isMarkedAsDraft} from './draft-registry';
import {Capability, type CapabilityClass} from '../capability';
import type {Roles} from '../capabilities';

export abstract class InterfaceEntity implements EntityCore {
  public readonly dto: EntityDto;
  public readonly ctx: ModelContext;
  public readonly name: string;
  public readonly type: EntityCore['type'];
  public readonly rename: string;
  public readonly description: StringField;
  public readonly up: BooleanField;
  public readonly schedule: StringField;
  public readonly status: {link: boolean; up: boolean; connected: boolean};
  public abstract readonly roles: Roles;
  #collection: InterfaceCollection | null = null;
  #statusProcessor: StatusProcessor | undefined;

  public get collection(): InterfaceCollection | null {
    return this.#collection;
  }

  public get isDraft(): boolean {
    return isMarkedAsDraft(this);
  }

  public get deviceEntities(): readonly InterfaceEntityType[] {
    return deviceEntitiesFor(this);
  }

  public get statusProcessor(): StatusProcessor {
    this.#statusProcessor ??= new StatusProcessor(this);

    return this.#statusProcessor;
  }

  constructor(dto: EntityDto, ctx: ModelContext, collection: InterfaceCollection | null = null) {
    const show = showData(dto);

    this.dto = dto;
    this.ctx = ctx;
    this.#collection = collection;
    this.name = show?.id ?? '';
    this.type = (show?.type ?? '') as EntityCore['type'];
    this.rename = (dto.sc['rename'] ?? '') as string;
    this.description = new StringField(this, 'description');
    this.up = new BooleanField(this, 'up');
    this.schedule = new StringField(this, 'schedule');
    this.status = {
      link: show?.link === 'up',
      up: show?.state === 'up',
      connected: show?.connected !== 'no',
    };

    this.statusProcessor.plugProcessor(ConfLayerProcessor);

    if (show?.traits?.includes('Mobile')) {
      this.statusProcessor.plugProcessor(MobileProcessor);
    }
  }

  public attach(collection: InterfaceCollection | null): void {
    this.#collection = collection;
  }

  protected use<C extends Capability>(capability: C): C {
    if (capability.processor) {
      this.statusProcessor.plugProcessor(capability.processor);
    }

    return capability;
  }

  protected plugProcessor(processor: Constructable<LayerProcessor>): void {
    this.statusProcessor.plugProcessor(processor);
  }

  public get<C extends Capability>(Cap: CapabilityClass<C>): C | undefined {
    const value = (this as unknown as Record<string, unknown>)[Cap.key];

    return value instanceof Cap ? value : undefined;
  }

  public getIndex(): number {
    return Number(showData(this.dto)?.index ?? -1);
  }

  public getGroup(): string {
    return String(showData(this.dto)?.group ?? '');
  }

  public getEntityByName(name: string): InterfaceEntityType | null {
    return findDeviceEntity(this, name);
  }

  public getUptime(): number {
    return showData(this.dto)?.uptime ?? 0;
  }

  public getCurrentMac(): string {
    const mac = showData(this.dto)?.mac;

    return typeof mac === 'string' ? mac : '';
  }

  public isPublic(): boolean {
    return showData(this.dto)?.['security-level'] === SECURITY_LEVEL.PUBLIC;
  }

  public hasTrait(trait: InterfaceTrait): boolean {
    const traitList = showData(this.dto)?.traits ?? [];

    return _.includes(traitList, trait);
  }

  public get usedby(): string[] {
    return showData(this.dto)?.usedby ?? [];
  }

  public getIp46Children(): Array<Ip46Entity> {
    return this.deviceEntities
      .filter((entity) => entity.name.startsWith(`${this.name}/`))
      .filter((entity) => entity.hasTrait('Ip46')) as Ip46Entity[];
  }

  public getConnectedIp46Child(): Ip46Entity | null {
    const connectedChild = this.getIp46Children().find((ip46Child) => {
      return ip46Child.getStatus().status === ENTITY_STATUS.CONNECTED;
    });

    return connectedChild || null;
  }

  public getIp46TypeParts(): EntityTypePart[] {
    return this.getIp46Children()[0]?.getTypeInfo().parts ?? [];
  }

  public getTypeInfo(): EntityTypeInfo {
    const constructor = this.constructor as typeof InterfaceEntity & {DEVICE_TYPE?: EntityTypePart};
    const parts: EntityTypePart[] = [constructor.DEVICE_TYPE ?? this.type];

    if (!this.hasTrait('Ip6')) {
      return {parts};
    }

    if (this.getIp46Children()[0]) {
      parts.push(...this.getIp46TypeParts());
    }

    return {parts};
  }

  public getStatus(inheritUnderlyingFailures: boolean = false): EntityStatusInfo {
    if (inheritUnderlyingFailures && _.has(this.dto.show, 'pending')) {
      const pending = this.dto.show.pending as InterfacePendingBlock;
      const blockingEntity = findDeviceEntity(this, String(pending?.interface ?? ''));

      if (blockingEntity) {
        return blockingEntity.getStatus(false);
      }

      const logMsg = [
        'Unable to get entity from the "pending" block',
        `"${this.name}" status will be returned as-is`,
      ].join(';');

      this.ctx.logger.warning(logMsg);
    }

    const statusInfo = this.statusProcessor.getStatus();

    if (statusInfo.status === ENTITY_STATUS.CONNECTED_TO_IPV6 && this.getConnectedIp46Child()) {
      statusInfo.status = ENTITY_STATUS.CONNECTED;
    }

    return statusInfo;
  }
}
