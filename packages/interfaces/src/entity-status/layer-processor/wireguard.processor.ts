import {readPeers} from '../../helpers';
import {
  ENTITY_STATUS,
  type EntityStatusInfo,
  type LayerProcessor,
  type ProcessLayerArgument,
  STATUS_TYPE,
} from '../status.types';

export class WireguardProcessor implements LayerProcessor {
  public readonly tag = 'WireguardProcessor';
  public readonly layer = 'link';
  public readonly processedDetails = ['wireguard'];

  public processLayer({layerStatus, entityStatus}: ProcessLayerArgument): EntityStatusInfo | null {
    if (layerStatus !== 'pending') {
      return null;
    }

    const peers = readPeers(entityStatus);

    if (peers.length === 0 || peers.some((peer) => peer['online'] === true)) {
      return null;
    }

    return {kind: layerStatus, status: ENTITY_STATUS.NO_HANDSHAKE, type: STATUS_TYPE.WARNING};
  }
}
