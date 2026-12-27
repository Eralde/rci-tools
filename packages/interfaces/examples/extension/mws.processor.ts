import {
  type EntityStatusInfo,
  type LayerProcessor,
  type ProcessLayerArgument,
  STATUS_TYPE,
} from '@rci-tools/interfaces';

export class MwsProcessor implements LayerProcessor {
  public readonly tag = 'MwsProcessor';
  public readonly layer = 'link';
  public readonly processedDetails = ['ethernet'];

  public processLayer({layerStatus}: ProcessLayerArgument): EntityStatusInfo | null {
    if (layerStatus !== 'pending') {
      return null;
    }

    return {kind: layerStatus, status: 'MWS_NO_LINK', type: STATUS_TYPE.WARNING};
  }
}
