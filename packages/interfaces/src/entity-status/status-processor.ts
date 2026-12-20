import * as _ from 'lodash-es';
import type {EntityCore} from '../entity-core';
import {
  ENTITY_STATUS,
  type EntityStatusInfo,
  IP_LAYERS,
  LAYER_CHECK_ORDER,
  type LayerProcessor,
  type LayerProcessorConf,
  REQUIRED_LAYERS,
  STATUS_TYPE,
} from './status.types';
import {
  type Constructable,
  type GenericInterfaceStatus,
  type GenericObject,
  type InterfaceLayerSummary,
  type InterfaceStatusDetails,
  type LayerName,
} from '../rci';

// A reply may lack `summary` or its `layer`, so every level is optional here.
type ReplySummary = {layer?: InterfaceLayerSummary} | null | undefined;
type DetailsPerLayer = Partial<Record<LayerName, InterfaceStatusDetails>>;

export class StatusProcessor {
  constructor(
    protected entity: EntityCore,
    protected layerProcessors: LayerProcessorConf = {},
  ) {
  }

  public plugProcessor<T extends LayerProcessor>(processorConstructor: Constructable<T>): void {
    const processor = new processorConstructor();
    const {tag, layer} = processor;

    if (!this.layerProcessors[layer]) {
      this.layerProcessors[layer] = new Map();
    }

    const processorsMap = this.layerProcessors[layer];

    if (processorsMap?.has(tag)) {
      return;
    }

    processorsMap?.set(tag, processor);
  }

  public getStatus(): EntityStatusInfo {
    const interfaceStatus = this.entity.dto.show;
    const details = interfaceStatus?.['details'] as GenericInterfaceStatus['details'];
    const summary = interfaceStatus['summary'] as ReplySummary;
    const statusPerLayer = summary?.layer;

    if (!statusPerLayer || !details) {
      return {kind: 'unknown', status: ENTITY_STATUS.UNKNOWN, type: STATUS_TYPE.INFO};
    }

    const existingLayers = _.keys(statusPerLayer) as LayerName[];
    const connectedStatusOrNull = this.checkIfConnected(interfaceStatus, existingLayers);

    if (connectedStatusOrNull !== null && connectedStatusOrNull.status !== ENTITY_STATUS.CONNECTED_TO_IPV6) {
      return connectedStatusOrNull;
    }

    const connectedIpv6Status = this.getConnectedIpv6Status(connectedStatusOrNull);

    if (connectedIpv6Status?.status === ENTITY_STATUS.CONNECTED) {
      return connectedIpv6Status;
    }

    const detailsPerLayer = this.getDetailsPerLayer(details, existingLayers);

    for (const layer of LAYER_CHECK_ORDER) {
      const layerProcessors = this.layerProcessors[layer];

      if (
        !statusPerLayer[layer]
        || statusPerLayer[layer] === 'running'
        || !layerProcessors
        || layerProcessors?.size === 0
      ) {
        continue;
      }

      const processors = Array.from(layerProcessors.values());

      for (const processor of processors) {
        const detailsWithMatchingStatus = processor.processedDetails.filter((key) => {
          return _.get(detailsPerLayer, [layer, key, 'status']) === statusPerLayer[layer];
        });

        // The status of the layer is determined by the `details` items
        // that are not processed by the current processor
        if (detailsWithMatchingStatus.length === 0) {
          continue;
        }

        const status = processor.processLayer({
          layerStatus: statusPerLayer[layer],
          layerDetails: detailsPerLayer[layer] ?? {},
          entityStatus: this.entity.dto.show,
          ctx: this.entity.ctx,
        });

        if (status) {
          return status;
        }
      }
    }

    if (connectedIpv6Status !== null) {
      return connectedIpv6Status;
    }

    this.entity.ctx.logger.warning(`Unable to determine "${this.entity.name}" status!`, {statusPerLayer, details});

    return {kind: 'unknown', status: ENTITY_STATUS.UNKNOWN, type: STATUS_TYPE.INFO};
  }

  protected getConnectedIpv6Status(statusInfo: EntityStatusInfo | null): EntityStatusInfo | null {
    if (statusInfo?.status !== ENTITY_STATUS.CONNECTED_TO_IPV6) {
      return null;
    }

    const connectedIp46Child = this.entity.deviceEntities.find((child) => {
      return child.name.startsWith(`${this.entity.name}/`)
        && child.hasTrait('Ip46')
        && child.getStatus().status === ENTITY_STATUS.CONNECTED;
    });

    return connectedIp46Child ? {...statusInfo, status: ENTITY_STATUS.CONNECTED} : statusInfo;
  }

  protected getDetailsPerLayer(
    details: GenericInterfaceStatus['details'],
    existingLayers: LayerName[],
  ): DetailsPerLayer {
    return existingLayers.reduce(
      (acc, layer) => {
        acc[layer] = _.pickBy(details, (item) => item.layer === layer);

        return acc;
      },
      {} as DetailsPerLayer,
    );
  }

  protected hasLayerSummary(layer: LayerName): boolean {
    const show = this.entity.dto.show;
    const summary = show?.['summary'] as GenericInterfaceStatus['summary'];

    return _.has(summary.layer, layer);
  }

  protected isLayerRunning(layer: LayerName): boolean {
    const show = this.entity.dto.show;
    const summary = show?.['summary'] as GenericInterfaceStatus['summary'];

    return summary?.layer[layer] === 'running';
  }

  // This method checks interface status __summary__ for two separate groups of layers:
  // - "base" layers (`conf`, `link`, `ctrl`)
  // - IP layers (`ipv4` and `ipv6`)
  //
  // If one of the base levels is not in the "running" state, this method will return `null`, which means that
  // the current state of the interface cannot be interpreted as "connected".
  //
  // If one of the IP layers is not in the "running" state, however, this method will return an
  // `EntityStatusInfo` object
  // with one of the two possible status values: `ENTITY_STATUS.CONNECTED` or `ENTITY_STATUS.CONNECTED_TO_IPV6`.
  //
  // The `ENTITY_STATUS.CONNECTED` status means that the interface is successfully connected and any additional
  // processing of status details is not necessary.
  //
  // The `ENTITY_STATUS.CONNECTED_TO_IPV6` status is returned if all levels except `ipv4` are in the "running" state.
  // This status should be additionally clarified by processing the `ipv4` level details for any IPv4-related issued
  // (e.g., an IPv4 address conflict).
  protected checkIfConnected(
    interfaceStatus: GenericObject,
    existingLayers: LayerName[],
  ): EntityStatusInfo | null {
    const existingRequiredLayers = REQUIRED_LAYERS.filter((layer) => existingLayers.includes(layer));

    if (existingRequiredLayers.some((layer) => !this.isLayerRunning(layer))) {
      return null;
    }

    // E.g. an AccessPoint included into a bridge
    if (IP_LAYERS.every((layer) => !this.hasLayerSummary(layer))) {
      return {
        kind: 'running',
        type: STATUS_TYPE.SUCCESS,
        status: ENTITY_STATUS.CONNECTED,
      };
    }

    // Append any additional data that might be useful
    // to display status info of a connected interface to this object
    const extraInfo = _.pickBy({
      address: interfaceStatus?.['address'] ?? '',
    });

    if (existingLayers.every((layer) => this.isLayerRunning(layer))) {
      return {
        kind: 'running',
        type: STATUS_TYPE.SUCCESS,
        status: ENTITY_STATUS.CONNECTED,
        extraInfo,
      };
    }

    if (IP_LAYERS.every((layer) => !this.isLayerRunning(layer))) {
      return null;
    }

    const partialStatusInfo: Omit<EntityStatusInfo, 'status'> = {
      kind: 'running',
      type: STATUS_TYPE.SUCCESS,
      extraInfo,
    };

    if (this.isLayerRunning('ipv4') && this.isLayerRunning('ipv6')) {
      return {
        ...partialStatusInfo,
        status: ENTITY_STATUS.CONNECTED,
      };
    }

    // We treat `this.isLayerRunning('ipv4') && !this.isLayerRunning('ipv6')`
    // as `ENTITY_STATUS.CONNECTED`, because for most people IPv4 only is good enough
    // (e.g., IPv6 is disabled in the configuration, so 'ipv6' layer status is 'disabled')
    return this.isLayerRunning('ipv4')
      ? {...partialStatusInfo, status: ENTITY_STATUS.CONNECTED}
      : {...partialStatusInfo, status: ENTITY_STATUS.CONNECTED_TO_IPV6};
  }
}
