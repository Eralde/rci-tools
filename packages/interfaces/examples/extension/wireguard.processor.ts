import {
  type EntityStatusInfo,
  type LayerProcessor,
  type ProcessLayerArgument,
  STATUS_TYPE,
} from '@rci-tools/interfaces';

interface WireguardPeerShow {
  online?: boolean;
}

interface WireguardShow {
  peer?: WireguardPeerShow[];
}

// `show interface` keeps the link layer `pending` while no peer has completed a handshake.
export class WireguardProcessor implements LayerProcessor {
  public readonly tag = 'WireguardProcessor';
  public readonly layer = 'link';
  public readonly processedDetails = ['wireguard'];

  public processLayer({layerStatus, entityStatus}: ProcessLayerArgument): EntityStatusInfo | null {
    const peers = (entityStatus['wireguard'] as WireguardShow | undefined)?.peer ?? [];

    if (peers.length === 0 || peers.some((peer) => peer.online === true)) {
      return null;
    }

    return {kind: layerStatus, status: 'WG_NO_HANDSHAKE', type: STATUS_TYPE.WARNING};
  }
}
